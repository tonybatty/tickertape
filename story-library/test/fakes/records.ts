import type { StoryRecord } from "../../src/types.js";

/** A fake hash: 64 lower-case hex characters worked out from the text. Not SHA-256, and not meant to be. */
export function fakeHash(text: string): string {
  let out = "";
  for (let seed = 0; seed < 8; seed += 1) {
    let h = (0x811c9dc5 ^ (seed * 0x9e3779b1)) >>> 0;
    for (let i = 0; i < text.length; i += 1) {
      h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
    }
    out += h.toString(16).padStart(8, "0");
  }
  return out;
}

/** A text of exactly `n` words, made by padding. Each word differs, so two texts of one length differ if `tag` does. */
export function textOfWords(n: number, tag = "w"): string {
  return Array.from({ length: n }, (_, i) => `${tag}${i}`).join(" ");
}

const SOURCE = "https://example.org/source";

/** A sound record: every fact sourced and old enough, a hash of its text, nothing unprintable. */
export function fakeRecord(overrides: Partial<StoryRecord> = {}): StoryRecord {
  const text = overrides.text ?? textOfWords(20);
  const base: StoryRecord = {
    id: "fake-story",
    title: "A Fake Story",
    author: "Ann Author",
    translator: "Tom Translator",
    selection: "first",
    order: 1,
    mark: "neither",
    markReason: "No. A fake story with no ghost.",
    text,
    textHash: fakeHash(text),
    unprintable: [],
    source: {
      ebook: 1,
      urlRead: SOURCE,
      fileSha256: fakeHash("file"),
      start: { line: "START", occurrence: 1 },
      end: { line: "END", occurrence: 1 },
    },
    facts: {
      authors: [{ name: "Ann Author", died: 1880, ancient: false, sourceUrl: SOURCE, verified: true }],
      translatorDied: { value: 1900, sourceUrl: SOURCE, verified: true },
      editionYear: { value: 1890, sourceUrl: SOURCE, verified: true },
      editionLabel: "Tales, Press, 1890",
    },
  };
  const merged: StoryRecord = { ...base, ...overrides };
  if (overrides.text !== undefined && overrides.textHash === undefined) merged.textHash = fakeHash(overrides.text);
  return merged;
}
