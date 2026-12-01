import { describe, expect, test } from "vitest";
import { runJob, type UsbDeviceLike, type UsbLike } from "../src/index.js";
import { createUsbTransport } from "../src/usb-transport.js";
import { createFakeClock } from "./fake-clock.js";
import { createFakeUsb } from "./fake-usb.js";
import { webProfile } from "./screen-helpers.js";
import { KNOWN_PRINTER, runOverUsb } from "./usb-helpers.js";

// Requirements 13.1 to 13.9

const document = { version: 1, parts: [{ name: "textLine", text: [{ text: "Hello", bold: false }] }] } as never;
const profile = webProfile({ width: 384, chunkBytes: 128 });

/** A UsbLike whose devices are the fake's, with `transferOut` or `close` replaced. */
function wrapped(usb: UsbLike, over: Partial<Pick<UsbDeviceLike, "transferOut" | "close">>): UsbLike {
  const wrap = (d: UsbDeviceLike): UsbDeviceLike => Object.create(d, Object.fromEntries(Object.entries(over).map(([k, v]) => [k, { value: v }])));
  return {
    ...usb,
    getDevices: async () => (await usb.getDevices()).map(wrap),
    requestDevice: async (o) => wrap(await usb.requestDevice(o)),
  };
}

async function run(usb: UsbLike) {
  return runJob({ document, profile, transport: createUsbTransport({ usb, profile }), onState: () => undefined });
}

describe("Usb_Transport", () => {
  test("a short write fails the job", async () => {
    const fake = createFakeUsb({ devices: [KNOWN_PRINTER], chooser: "pick-first", claim: "ok", clock: createFakeClock() });
    const usb = wrapped(fake.usb, { transferOut: async (_e, data) => ({ status: "ok", bytesWritten: data.length - 1 }) });
    expect(await run(usb)).toEqual({ kind: "failed", reason: "write-failed" });
  });

  test("a status of stall fails the job", async () => {
    const fake = createFakeUsb({ devices: [KNOWN_PRINTER], chooser: "pick-first", claim: "ok", clock: createFakeClock() });
    const usb = wrapped(fake.usb, { transferOut: async (_e, data) => ({ status: "stall", bytesWritten: data.length }) });
    expect(await run(usb)).toEqual({ kind: "failed", reason: "write-failed" });
  });

  test("a rejection that is not a lost device is write-failed", async () => {
    const fake = createFakeUsb({ devices: [KNOWN_PRINTER], chooser: "pick-first", claim: "ok", clock: createFakeClock() });
    const usb = wrapped(fake.usb, { transferOut: () => Promise.reject(new Error("odd")) });
    expect(await run(usb)).toEqual({ kind: "failed", reason: "write-failed" });
  });

  test("the device is closed once after the last chunk and once after a failure", async () => {
    const done = await runOverUsb({ document, profile });
    expect(done.state).toEqual({ kind: "done" });
    expect(done.fake.log.filter((l) => l === "close")).toHaveLength(1);
    expect(done.fake.log.at(-1)).toBe("removeEventListener:disconnect");

    const failed = await runOverUsb({ document, profile, fake: { dropAfterBytes: 3 } });
    expect(failed.state.kind).toBe("failed");
    expect(failed.fake.log.filter((l) => l === "close")).toHaveLength(1);

    const claim = await runOverUsb({ document, profile, fake: { claim: "refuse" } });
    expect(claim.fake.log.filter((l) => l === "close")).toHaveLength(1);
  });

  test("a close that throws does not throw out", async () => {
    const fake = createFakeUsb({ devices: [KNOWN_PRINTER], chooser: "pick-first", claim: "ok", clock: createFakeClock() });
    const usb = wrapped(fake.usb, { close: () => Promise.reject(new Error("stuck")) });
    expect(await run(usb)).toEqual({ kind: "done" });
  });

  test("a connect event after a disconnect lets the next job find the device through getDevices", async () => {
    const clock = createFakeClock();
    const fake = createFakeUsb({ devices: [KNOWN_PRINTER], chooser: "cancel", claim: "ok", clock });
    const transport = createUsbTransport({ usb: fake.usb, profile });
    let pulled = false;
    const first = await runJob({
      document,
      profile,
      transport,
      onState: (s) => {
        if (!pulled && s.kind === "sending" && s.accepted === 1) {
          pulled = true;
          fake.fire("disconnect");
        }
      },
    });
    expect(first).toEqual({ kind: "failed", reason: "unplugged" });

    fake.fire("connect");
    const before = fake.received().length;
    const second = await runJob({ document, profile, transport, onState: () => undefined });
    expect(second).toEqual({ kind: "done" });
    expect(fake.received().length).toBeGreaterThan(before);
    expect(fake.log.some((l) => l.startsWith("requestDevice"))).toBe(false);
  });

  test("the configuration is selected only when none is", async () => {
    const without = await runOverUsb({ document, profile, fake: { devices: [{ ...KNOWN_PRINTER, configured: false }] } });
    expect(without.fake.log.filter((l) => l.startsWith("selectConfiguration"))).toHaveLength(1);
    const withOne = await runOverUsb({ document, profile, fake: { devices: [{ ...KNOWN_PRINTER, configured: true }] } });
    expect(withOne.state).toEqual({ kind: "done" });
    expect(withOne.fake.log.filter((l) => l.startsWith("selectConfiguration"))).toHaveLength(0);
  });

  test("the steps run in order: open, select, claim, then writes", async () => {
    const r = await runOverUsb({ document, profile });
    const names = r.fake.log.map((l) => l.split(":")[0]);
    const at = (n: string) => names.indexOf(n);
    expect(at("open")).toBeLessThan(at("selectConfiguration"));
    expect(at("selectConfiguration")).toBeLessThan(at("claimInterface"));
    expect(at("claimInterface")).toBeLessThan(at("transferOut"));
  });

  test("a device with no OUT endpoint is wrong-device and nothing is written", async () => {
    const r = await runOverUsb({ document, profile, fake: { devices: [{ ...KNOWN_PRINTER, outEndpoint: false }] } });
    expect(r.state).toEqual({ kind: "failed", reason: "wrong-device" });
    expect(r.fake.received().length).toBe(0);
  });
});
