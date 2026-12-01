import { indentOption, type PartDefinition } from "../definition.js";

/** An embedded image (Requirements 6, 17.1). There is no URL or file option by design. */
export const imageDefinition = {
  name: "image",
  description:
    "An image embedded as base64 data. If `fill` is true it takes precedence over `widthMm`.",
  isContainer: false,
  allowsPriorityAndVariants: true,
  options: [
    {
      name: "image",
      kind: { kind: "imageData" },
      required: true,
      description: "Base64 data with its declared width, height and byte size.",
    },
    {
      name: "alignment",
      kind: { kind: "enum", values: ["left", "center", "right"] },
      required: false,
      default: "left",
      description: "Horizontal placement of the image.",
    },
    {
      name: "fill",
      kind: { kind: "boolean" },
      required: false,
      default: false,
      description: "Stretch the image to the full width. Takes precedence over `widthMm`.",
    },
    {
      name: "widthMm",
      kind: { kind: "number", min: 0, exclusiveMin: true, maxFromLimit: "maxImageWidthMm" },
      required: false,
      description: "Physical image width in millimetres.",
    },
    indentOption,
  ],
} as const satisfies PartDefinition;
