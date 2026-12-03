import type { UsbConfigurationLike, UsbDeviceLike, UsbLike } from "./usb-like.js";
import { USB_VENDORS } from "./usb-vendors.js";
import type { FailureReason } from "./transport.js";

// Finding the printer (browser-printing, Requirement 12). A device the browser already allows is
// reused without a chooser. Otherwise the chooser is asked once.

const PRINTER_CLASS = 0x07;

export type FindResult = { ok: true; device: UsbDeviceLike } | { ok: false; reason: "no-printer-chosen" | FailureReason };

/** The selected configuration, or the first one the device lists when none is selected yet. */
export function configurationOf(device: UsbDeviceLike): UsbConfigurationLike | null {
  return device.configuration ?? device.configurations[0] ?? null;
}

function hasPrinterInterface(device: UsbDeviceLike): boolean {
  const config = configurationOf(device);
  return config?.interfaces.some((i) => i.alternates.some((a) => a.interfaceClass === PRINTER_CLASS)) ?? false;
}

/** 0 for a printer interface, 1 for a listed vendor, 2 for anything else. */
function rank(device: UsbDeviceLike): 0 | 1 | 2 {
  if (hasPrinterInterface(device)) return 0;
  return USB_VENDORS.some((v) => v.vendorId === device.vendorId) ? 1 : 2;
}

/**
 * Class 7 interface with an OUT endpoint first, then the first interface with a bulk OUT endpoint.
 * Returns null when there is none.
 */
export function findEndpoint(device: UsbDeviceLike): { interfaceNumber: number; endpointNumber: number } | null {
  const config = configurationOf(device);
  if (config === null) return null;
  const options = config.interfaces.flatMap((i) => i.alternates.map((a) => ({ i, a })));
  const out = (a: { endpoints: readonly { direction: string; type: string; endpointNumber: number }[] }, bulkOnly: boolean) =>
    a.endpoints.find((e) => e.direction === "out" && (!bulkOnly || e.type === "bulk"));
  for (const { i, a } of options) {
    const e = a.interfaceClass === PRINTER_CLASS ? out(a, false) : undefined;
    if (e !== undefined) return { interfaceNumber: i.interfaceNumber, endpointNumber: e.endpointNumber };
  }
  for (const { i, a } of options) {
    const e = out(a, true);
    if (e !== undefined) return { interfaceNumber: i.interfaceNumber, endpointNumber: e.endpointNumber };
  }
  return null;
}

function checked(device: UsbDeviceLike): FindResult {
  return findEndpoint(device) === null ? { ok: false, reason: "wrong-device" } : { ok: true, device };
}

/**
 * 1. Reuse the best known device (printer interface, then listed vendor, then any when `anyDevice`).
 * 2. Otherwise ask the chooser once. Any rejection of the chooser is `no-printer-chosen`, because a
 *    cancelled chooser and a chooser with no match cannot be told apart (design, "Finding the printer").
 * Never throws.
 */
export async function findDevice(usb: UsbLike, o: { anyDevice: boolean; chooser?: boolean }): Promise<FindResult> {
  let known: UsbDeviceLike[] = [];
  try {
    known = await usb.getDevices();
  } catch {
    known = [];
  }
  let best: UsbDeviceLike | undefined;
  let bestRank = 3;
  for (const device of known) {
    const r = rank(device);
    if (r === 2 && !o.anyDevice) continue;
    if (r < bestRank) {
      best = device;
      bestRank = r;
    }
  }
  if (best !== undefined) return checked(best);
  // Print now: a browser opens the chooser only after a click, so a page with no click must not ask (print-now, Requirement 2.2).
  if (o.chooser === false) return { ok: false, reason: "no-printer-chosen" };

  const filters = o.anyDevice ? [] : [{ classCode: PRINTER_CLASS }, ...USB_VENDORS.map((v) => ({ vendorId: v.vendorId }))];
  try {
    return checked(await usb.requestDevice({ filters }));
  } catch {
    return { ok: false, reason: "no-printer-chosen" };
  }
}
