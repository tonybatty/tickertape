import { indentOption, type PartDefinition } from "../definition.js";

/** A QR code (Requirements 18, 17.1). `data` is limited by UTF-8 byte length. */
export const qrCodeDefinition = {
  name: "qrCode",
  description: "A QR code that encodes a non-empty string.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [
    {
      name: "data",
      kind: { kind: "string", nonEmpty: true, maxBytesFromLimit: "maxQrDataLength" },
      required: true,
      description: "The text to encode, at most maxQrDataLength UTF-8 bytes.",
    },
    indentOption,
  ],
} as const satisfies PartDefinition;
