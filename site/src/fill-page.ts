/** Turns the five characters that HTML reads into entities. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => (c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === '"' ? "&quot;" : "&#39;"));
}

export type FillResult = { ok: true; html: string } | { ok: false; message: string };

const TOKEN = /%[A-Z][A-Z0-9_]*%/g;
/** Left for `stampPage` of @tickertape/deploy. */
const LEFT_FOR_STAMP = "%BUILD_VERSION%";

/**
 * Puts each value in its `%TOKEN%`, escaped, in one pass, so a value that holds `%OTHER%` is never filled again.
 * Fails, naming the token, when a value has no token in the page, a token has no value, or a value is empty.
 */
export function fillPage(html: string, values: Readonly<Record<string, string>>): FillResult {
  const inPage = new Set(html.match(TOKEN) ?? []);
  for (const [token, value] of Object.entries(values)) {
    if (value === "") return { ok: false, message: `The value for ${token} is empty.` };
    if (!inPage.has(token)) return { ok: false, message: `The page has no ${token} token.` };
  }
  for (const token of inPage) {
    if (token !== LEFT_FOR_STAMP && !Object.hasOwn(values, token)) return { ok: false, message: `The page has ${token} and no value for it.` };
  }
  return { ok: true, html: html.replace(TOKEN, (token) => (Object.hasOwn(values, token) ? escapeHtml(values[token]!) : token)) };
}
