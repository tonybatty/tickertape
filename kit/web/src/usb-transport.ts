import type { OpenResult, SendResult, Transport } from "./transport.js";
import type { WebDeviceProfile } from "./profile.js";
import { findDevice, findEndpoint } from "./usb-find.js";
import type { FindResult } from "./usb-find.js";
import type { UsbDeviceLike, UsbLike } from "./usb-like.js";

// The USB Transport (browser-printing, Requirements 2.3 and 13). `usb` is injected: the browser
// passes `navigator.usb`, tests pass the Fake_Usb. A rejection is turned into a Failure_Reason at
// the call that rejected. Nothing is logged and no raw error is kept, so no raw text can reach a
// visitor.

const checkedDevice = (device: UsbDeviceLike): FindResult => (findEndpoint(device) === null ? { ok: false, reason: "wrong-device" } : { ok: true, device });

export function createUsbTransport(o: { usb: UsbLike; profile: WebDeviceProfile; anyDevice?: boolean; chooser?: boolean; device?: UsbDeviceLike }): Transport {
  let device: UsbDeviceLike | undefined;
  let endpointNumber = 0;
  let lost = false;
  let acceptedBytes = 0;
  const onDisconnect = (e: { device: UsbDeviceLike }): void => {
    if (e.device === device) lost = true;
  };

  async function release(): Promise<void> {
    const held = device;
    device = undefined;
    if (held === undefined) return;
    try {
      await held.close();
    } catch {
      // A device that will not close does not change the result.
    }
    try {
      o.usb.removeEventListener("disconnect", onDisconnect);
    } catch {
      // Same: nothing to do.
    }
  }

  async function open(): Promise<OpenResult> {
    lost = false;
    acceptedBytes = 0;
    // A held device (a visitor connected it earlier) is used again, so a second chooser never opens.
    const found = o.device !== undefined ? checkedDevice(o.device) : await findDevice(o.usb, { anyDevice: o.anyDevice === true, chooser: o.chooser !== false });
    if (!found.ok) return found;
    const picked = found.device;
    const endpoint = findEndpoint(picked);
    if (endpoint === null) return { ok: false, reason: "wrong-device" };
    device = picked;
    endpointNumber = endpoint.endpointNumber;
    o.usb.addEventListener("disconnect", onDisconnect);
    try {
      await picked.open();
      if (picked.configuration === null) {
        const first = picked.configurations[0];
        if (first === undefined) {
          await release();
          return { ok: false, reason: "wrong-device" };
        }
        await picked.selectConfiguration(first.configurationValue);
      }
      await picked.claimInterface(endpoint.interfaceNumber);
    } catch {
      // Opening, selecting and claiming fail when something else holds the printer.
      await release();
      return { ok: false, reason: "in-use" };
    }
    return { ok: true };
  }

  async function send(chunk: Uint8Array): Promise<SendResult> {
    const held = device;
    if (held === undefined) return { ok: false, reason: "write-failed", acceptedBytes };
    if (lost) return { ok: false, reason: "unplugged", acceptedBytes };
    try {
      const result = await held.transferOut(endpointNumber, chunk);
      if (result.status === "ok" && result.bytesWritten === chunk.length) {
        acceptedBytes += chunk.length;
        return { ok: true };
      }
    } catch (error) {
      const name = typeof error === "object" && error !== null ? (error as { name?: unknown }).name : undefined;
      return { ok: false, reason: lost || name === "NetworkError" ? "unplugged" : "write-failed", acceptedBytes };
    }
    return { ok: false, reason: lost ? "unplugged" : "write-failed", acceptedBytes };
  }

  return { id: "usb", open, send, close: release };
}
