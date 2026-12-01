import { validateDeviceProfile, type DeviceProfile, type NormalizedDeviceProfile } from "@tickertape/core";

// The Transport contract (browser-printing, Requirement 2). A Transport moves bytes to a
// device. It has open, send and close, and none of them throws.

export const FAILURE_REASONS = ["in-use", "unplugged", "write-failed", "wrong-device", "draw-failed"] as const;
export type FailureReason = (typeof FAILURE_REASONS)[number];

export type OpenResult = { ok: true } | { ok: false; reason: "no-printer-chosen" | FailureReason };
export type SendResult = { ok: true } | { ok: false; reason: FailureReason; acceptedBytes: number };

export interface Transport {
  readonly id: "screen" | "usb";
  open(): Promise<OpenResult>;
  send(chunk: Uint8Array): Promise<SendResult>;
  close(): Promise<void>;
}

export type WebErrorCode =
  | "invalid-chunk-bytes"
  | "empty-bytes"
  | "invalid-profile"
  | "invalid-print-width"
  | "invalid-app-name"
  | "malformed-escpos";

/** Same shape as the core's RasterError. It does not import the core's internal `fail`. */
export interface WebError {
  code: WebErrorCode;
  message: string;
  field?: string;
  /** Byte offset, for a failure to read ESC/POS bytes. */
  offset?: number;
}

export type Result<T extends object = object> = ({ ok: true } & T) | { ok: false; error: WebError };

export const webFail = (
  code: WebErrorCode,
  message: string,
  field?: string,
  offset?: number,
): { ok: false; error: WebError } => {
  const error: WebError = { code, message };
  if (field !== undefined) error.field = field;
  if (offset !== undefined) error.offset = offset;
  return { ok: false, error };
};

/** Cuts the bytes into Chunks of `chunkBytes`, the last one possibly shorter. */
export function splitChunks(bytes: Uint8Array, chunkBytes: number): Result<{ chunks: Uint8Array[] }> {
  if (typeof chunkBytes !== "number" || !Number.isInteger(chunkBytes) || chunkBytes < 1) {
    return webFail("invalid-chunk-bytes", "chunkBytes must be a whole number of 1 or more.", "chunkBytes");
  }
  if (bytes.length === 0) return webFail("empty-bytes", "There are no bytes to split.", "bytes");
  const chunks: Uint8Array[] = [];
  for (let at = 0; at < bytes.length; at += chunkBytes) chunks.push(bytes.slice(at, at + chunkBytes));
  return { ok: true, chunks };
}

/**
 * Printing needs ESC/POS. PROFILE_58MM and PROFILE_80MM name the png driver, so this copies the
 * device part of the profile (a Web_Device_Profile's `web` block is left out), sets the driver to
 * `escpos-raster` and validates the copy.
 */
export function toEscposProfile(p: DeviceProfile): Result<{ profile: NormalizedDeviceProfile }> {
  const copy: DeviceProfile = { name: p.name, printer: p.printer, driver: "escpos-raster", cutter: p.cutter };
  if (p.transport !== undefined) copy.transport = p.transport;
  if (p.escpos !== undefined) copy.escpos = p.escpos;
  const checked = validateDeviceProfile(copy);
  if (!checked.ok) return webFail("invalid-profile", checked.error.message, checked.error.field);
  return { ok: true, profile: checked.profile };
}
