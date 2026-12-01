import { describe, expect, test } from "vitest";
import { createFakeClock } from "./fake-clock.js";
import { createFakeUsb, type FakeDeviceSpec, type FakeUsbOptions } from "./fake-usb.js";

// Requirements 11.3, 11.4, 11.5

const printer: FakeDeviceSpec = { vendorId: 0x04b8, productId: 1, interfaceClass: 7, known: false };

function make(o: Partial<FakeUsbOptions> = {}) {
  const clock = createFakeClock();
  const fake = createFakeUsb({ devices: [printer], chooser: "pick-first", claim: "ok", clock, ...o });
  return { fake, clock };
}

const bytes = (n: number) => Uint8Array.from({ length: n }, (_v, i) => i % 251);

describe("Fake_Usb", () => {
  test("the chooser cancels when told to", async () => {
    const { fake } = make({ chooser: "cancel" });
    await expect(fake.usb.requestDevice({ filters: [{ classCode: 7 }] })).rejects.toMatchObject({ name: "NotFoundError" });
  });

  test("the chooser picks the first device that matches the filters", async () => {
    const { fake } = make({ devices: [{ ...printer, interfaceClass: 3, vendorId: 1 }, printer] });
    const device = await fake.usb.requestDevice({ filters: [{ classCode: 7 }] });
    expect(device.vendorId).toBe(0x04b8);
    await expect(fake.usb.requestDevice({ filters: [{ vendorId: 99 }] })).rejects.toMatchObject({ name: "NotFoundError" });
  });

  test("the claim is refused when told to", async () => {
    const { fake } = make({ claim: "refuse" });
    const device = await fake.usb.requestDevice({ filters: [] });
    await device.open();
    await expect(device.claimInterface(0)).rejects.toBeDefined();
  });

  test.each([0, 1, 99, 100])("dropAfterBytes %i holds exactly the bytes up to N and rejects the rest", async (n) => {
    const { fake } = make({ dropAfterBytes: n });
    const device = await fake.usb.requestDevice({ filters: [] });
    const events: string[] = [];
    fake.usb.addEventListener("disconnect", () => events.push("disconnect"));
    const first = await device.transferOut(1, bytes(100));
    expect(first.bytesWritten).toBe(Math.min(n, 100));
    expect(fake.received()).toEqual(bytes(100).slice(0, Math.min(n, 100)));
    if (n < 100) {
      expect(events).toEqual(["disconnect"]);
      await expect(device.transferOut(1, bytes(5))).rejects.toMatchObject({ name: "NetworkError" });
      await expect(device.transferOut(1, bytes(5))).rejects.toMatchObject({ name: "NetworkError" });
      expect(fake.received().length).toBe(n);
    } else {
      expect(events).toEqual([]);
    }
  });

  test("a slow device waits on the clock for each write", async () => {
    const { fake, clock } = make({ slowMs: 7 });
    const device = await fake.usb.requestDevice({ filters: [] });
    await device.transferOut(1, bytes(3));
    await device.transferOut(1, bytes(3));
    expect(clock.sleeps).toEqual([7, 7]);
  });

  test("known devices come back from getDevices, and others do not", async () => {
    const { fake } = make({ devices: [{ ...printer, known: true }, { ...printer, productId: 2 }] });
    const list = await fake.usb.getDevices();
    expect(list.map((d) => d.productId)).toEqual([1]);
  });

  test("a disconnect removes the device from getDevices and a connect brings it back", async () => {
    const { fake } = make({ devices: [{ ...printer, known: true }] });
    fake.fire("disconnect");
    expect(await fake.usb.getDevices()).toEqual([]);
    fake.fire("connect");
    expect((await fake.usb.getDevices()).length).toBe(1);
  });

  test("the log lists the calls in order", async () => {
    const { fake } = make();
    const device = await fake.usb.requestDevice({ filters: [{ classCode: 7 }] });
    await device.open();
    await device.selectConfiguration(1);
    await device.claimInterface(0);
    await device.transferOut(1, bytes(4));
    await device.close();
    expect(fake.log).toEqual([
      'requestDevice:[{"classCode":7}]',
      "open",
      "selectConfiguration:1",
      "claimInterface:0",
      "transferOut:1:4",
      "close",
    ]);
  });

  test("a device with no class 7 interface and no OUT endpoint can be made", async () => {
    const { fake } = make({ devices: [{ vendorId: 5, productId: 5, interfaceClass: 3, known: true, outEndpoint: false }] });
    const [device] = await fake.usb.getDevices();
    const alternates = device!.configurations[0]!.interfaces.flatMap((i) => i.alternates);
    expect(alternates.some((a) => a.interfaceClass === 7)).toBe(false);
    expect(alternates.flatMap((a) => a.endpoints).some((e) => e.direction === "out")).toBe(false);
  });

  test("a device can start with its configuration selected", async () => {
    const { fake } = make({ devices: [{ ...printer, known: true, configured: true }] });
    const [device] = await fake.usb.getDevices();
    expect(device!.configuration).not.toBeNull();
  });
});
