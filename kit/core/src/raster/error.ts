// Errors for raster-encoding. Every failure in kit/core/src/raster is a returned
// RasterError. Nothing there throws on bad input (design.md, "Error handling").

export type RasterErrorCode =
  | "invalid-bitmap"
  | "invalid-profile"
  | "unknown-font"
  | "unsupported-glyph"
  | "item-out-of-bounds"
  | "invalid-scale"
  | "image-decode-failed"
  | "image-size-mismatch"
  | "qr-too-much-data"
  | "qr-size-mismatch"
  | "unknown-driver"
  | "invalid-device-profile"
  | "empty-job"
  | "width-mismatch"
  | "width-not-byte-aligned"
  | "invalid-cuts"
  | "partial-cut-not-supported"
  | "malformed-escpos"
  | "malformed-png";

export interface RasterError {
  code: RasterErrorCode;
  /** Says what failed and names the item, Receipt, field, offset or count involved. */
  message: string;
  receiptIndex?: number;
  field?: string;
  /** Byte offset, for a decoder error. */
  offset?: number;
}

export type Failure = { ok: false; error: RasterError };
export type Result<T extends object = object> = ({ ok: true } & T) | Failure;

/** Builds a failure without any undefined optional field. */
export function fail(code: RasterErrorCode, message: string, extra: Omit<RasterError, "code" | "message"> = {}): Failure {
  const error: RasterError = { code, message };
  if (extra.receiptIndex !== undefined) error.receiptIndex = extra.receiptIndex;
  if (extra.field !== undefined) error.field = extra.field;
  if (extra.offset !== undefined) error.offset = extra.offset;
  return { ok: false, error };
}
