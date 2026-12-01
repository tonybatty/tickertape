import { pngDriver, type Bitmap } from "@tickertape/core";
import type { WebDeviceProfile } from "./profile.js";
import { toEscposProfile, type FailureReason } from "./transport.js";

// Saving a PNG and the printer bytes (browser-printing, Requirement 9).

export interface Downloader {
  download(name: string, mime: string, bytes: Uint8Array): void;
}

export type SaveResult = { ok: true } | { ok: false; reason: FailureReason };

const two = (n: number): string => String(n).padStart(2, "0");

/** `tickertape-2026-12-02-80mm.escpos`. The date is the UTC date, so the name does not depend on the computer's zone. */
export function saveFileName(date: Date, paperMm: 58 | 80, extension: "png" | "escpos"): string {
  const day = `${String(date.getUTCFullYear()).padStart(4, "0")}-${two(date.getUTCMonth() + 1)}-${two(date.getUTCDate())}`;
  return `tickertape-${day}-${paperMm}mm.${extension}`;
}

interface SaveDeps {
  downloader: Downloader;
  profile: WebDeviceProfile;
  now: Date;
}

function hand(deps: SaveDeps, extension: "png" | "escpos", mime: string, bytes: Uint8Array): SaveResult {
  try {
    deps.downloader.download(saveFileName(deps.now, deps.profile.web.paperMm, extension), mime, bytes);
    return { ok: true };
  } catch {
    // The raw error is never kept for display.
    return { ok: false, reason: "write-failed" };
  }
}

/** The receipt as a PNG file. */
export function savePng(bitmap: Bitmap, deps: SaveDeps): SaveResult {
  try {
    const profile = toEscposProfile(deps.profile);
    if (!profile.ok) return { ok: false, reason: "write-failed" };
    const encoded = pngDriver.encode({ receipts: [bitmap] }, profile.profile);
    if (!encoded.ok) return { ok: false, reason: "write-failed" };
    return hand(deps, "png", "image/png", encoded.outputs[0]!);
  } catch {
    return { ok: false, reason: "write-failed" };
  }
}

/** The exact ESC/POS bytes of the job, the same bytes the Usb_Transport sends. */
export function saveBytes(bytes: Uint8Array, deps: SaveDeps): SaveResult {
  return hand(deps, "escpos", "application/octet-stream", bytes);
}
