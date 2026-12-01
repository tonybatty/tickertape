import type { ReceiptDocument } from "@tickertape/core";
import { runJob, type JobState, type WebDeviceProfile } from "../src/index.js";
import { createUsbTransport } from "../src/usb-transport.js";
import { createFakeClock, type FakeClock } from "./fake-clock.js";
import { createFakeUsb, type FakeDeviceSpec, type FakeUsb, type FakeUsbOptions } from "./fake-usb.js";

// Shared helpers for the USB Transport tests.

export const KNOWN_PRINTER: FakeDeviceSpec = { vendorId: 0x04b8, productId: 1, interfaceClass: 7, known: true };

export interface UsbRun {
  state: JobState;
  fake: FakeUsb;
  clock: FakeClock;
  bytes: Uint8Array;
  states: JobState[];
}

/** One Job through `runJob` and a Usb_Transport over a Fake_Usb. */
export async function runOverUsb(o: {
  document: ReceiptDocument;
  profile: WebDeviceProfile;
  fake?: Partial<Omit<FakeUsbOptions, "clock">>;
  onState?: (state: JobState, fake: FakeUsb) => void;
}): Promise<UsbRun> {
  const clock = createFakeClock();
  const fake = createFakeUsb({ devices: [KNOWN_PRINTER], chooser: "pick-first", claim: "ok", ...o.fake, clock });
  const transport = createUsbTransport({ usb: fake.usb, profile: o.profile });
  const states: JobState[] = [];
  let bytes: Uint8Array = new Uint8Array(0);
  const state = await runJob({
    document: o.document,
    profile: o.profile,
    transport,
    onState: (s) => {
      states.push(s);
      o.onState?.(s, fake);
    },
    onReady: (r) => {
      bytes = r.bytes;
    },
  });
  return { state, fake, clock, bytes, states };
}
