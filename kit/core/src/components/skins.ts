import type { Skin } from "./types.js";

// Plain data. Each piece's task adds that piece's marks. `index.ts` turns these into
// accepted skins with `defineSkin`. Nothing in the library tests a skin's `id`.

export const everydaySkinData: Skin = {
  id: "everyday",
  label: "Everyday",
  roles: {
    title: { bold: true, upper: false },
    heading: { bold: true, upper: false },
    body: { bold: false, upper: false },
  },
  marks: {},
};

export const halloweenSkinData: Skin = {
  id: "halloween",
  label: "Halloween",
  roles: {
    title: { bold: true, upper: true },
    heading: { bold: true, upper: true },
    body: { bold: true, upper: false },
  },
  marks: {},
};
