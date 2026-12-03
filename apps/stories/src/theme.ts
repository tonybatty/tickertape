/** The colours of the page. `style.css` holds the same hex values, and a test checks that they agree. */
export const PALETTE = {
  page: "#ebe4d2",
  machine: "#f4efe2",
  ink: "#1d1b17",
  accent: "#8c2a1a",
  button: "#d3b27a",
  buttonInk: "#1d1b17",
} as const;

export type PaletteName = keyof typeof PALETTE;

function channel(hex: string, at: number): number {
  const c = parseInt(hex.slice(at, at + 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

/** The WCAG contrast ratio of two `#rrggbb` colours, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Every pair of text colour and background colour the page uses. */
export const TEXT_PAIRS: readonly (readonly [PaletteName, PaletteName])[] = [
  ["ink", "page"],
  ["ink", "machine"],
  ["accent", "page"],
  ["accent", "machine"],
  ["buttonInk", "button"],
];
