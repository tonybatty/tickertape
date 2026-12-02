import { BROWSER_LINE, REPO_STEPS, SITE_TEXT } from "../../src/copy";

export const BANNED = ["production", "stable", "published", "supports every printer", "works with any printer", "click here"];

/** Every string of the page text, with a label for a failure message. */
export function allText(): { label: string; text: string }[] {
  return [
    ...Object.entries(SITE_TEXT).map(([key, text]) => ({ label: `SITE_TEXT.${key}`, text })),
    ...REPO_STEPS.map((step, i) => ({ label: `REPO_STEPS[${i}]`, text: step.text })),
    { label: "BROWSER_LINE", text: BROWSER_LINE },
  ];
}

/** The style rules of Property 7 for one string. Returns the rules it breaks. */
export function styleDefects(text: string): string[] {
  const defects: string[] = [];
  if (text.trim() === "") defects.push("empty");
  if (/[\u2014\u2013]/.test(text)) defects.push("dash");
  if (text.includes("!")) defects.push("exclamation mark");
  if (/\b(null|undefined)\b|NaN/.test(text)) defects.push("null, undefined or NaN");
  for (const word of BANNED) if (text.toLowerCase().includes(word)) defects.push(`banned: ${word}`);
  return defects;
}
