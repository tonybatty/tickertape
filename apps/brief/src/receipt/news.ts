import type { DateKey, NewsDay } from "./types.js";
import { isGentle } from "./gentle.js";
import { wrapText } from "./todos.js";
import { WORDS } from "./words.js";

// Wikipedia's featured feed, read strictly. Headlines become plain text and are cut to two lines.
// No HTML parser runs and no markup is ever made.

export function newsUrl(date: DateKey): string {
  const [y, m, d] = date.split("-");
  return `https://api.wikimedia.org/feed/v1/wikipedia/en/featured/${y}/${m}/${d}`;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };

export function plainText(html: string): string {
  // Tags go with no space, so "Party</a>, led" stays "Party, led". The feed puts spaces outside its tags.
  const noTags = html.replace(/<[^>]*>/g, "").replace(/[<>]/g, " ");
  const decoded = noTags.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+|#39);/g, (whole, name: string) => {
    if (name in ENTITIES) return ENTITIES[name]!;
    if (name.startsWith("#")) {
      const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      if (Number.isInteger(code) && code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)) {
        const ch = String.fromCodePoint(code);
        return ch === "<" || ch === ">" ? " " : ch;
      }
      return " ";
    }
    return whole;
  });
  // A decoded "&lt;" must not bring a bracket back, and a decoded "&amp;lt;" must not become an entity.
  return decoded
    .replace(/[<>]/g, " ")
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, "& $1;")
    .replace(/\s+/g, " ")
    .trim();
}

const POSITION = "(?:and|to|from|far|top|bottom|upper|lower|front|back|middle|left|right|centre|center|second|third|row)";

/**
 * Takes the picture caption words out of a news sentence: "(pictured)", "(pictured left)", "(left)", "(right)",
 * "in pictured", "pictured centre". The feed writes them for a picture the receipt does not have. Only bracketed
 * position words go, so "Left Party" stays. No other word changes. Idempotent.
 */
export function stripCaptionWords(text: string): string {
  return text
    .replace(/\s*\(\s*pictured\b[^()]*\)/gi, "")
    .replace(new RegExp(`\\s*\\(\\s*${POSITION}(?:[\\s,]+${POSITION})*\\s*\\)`, "gi"), "")
    .replace(/\s+in pictured\b/gi, "")
    .replace(/\s+pictured (?:left|right|centre|center)\b/gi, "")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** The text whole when it fits two lines of `columns`, else cut at a word and ended with "…". */
export function shortenHeadline(text: string, columns: number): string {
  const lines = wrapText(text, columns);
  if (lines.length <= 2) return text;
  const line1 = lines[0]!;
  const words = lines[1]!.split(" ");
  let line2 = words.join(" ");
  while (Array.from(line2 + "…").length > columns && words.length > 1) {
    words.pop();
    line2 = words.join(" ");
  }
  if (Array.from(line2 + "…").length > columns) line2 = Array.from(line2).slice(0, columns - 1).join("");
  return `${line1} ${line2}…`;
}

export function parseNews(json: unknown): { ok: true; day: NewsDay } | { ok: false } {
  try {
    if (typeof json !== "object" || json === null) return { ok: false };
    const j = json as Record<string, unknown>;
    const news = j["news"];
    if (!Array.isArray(news)) return { ok: false };
    const headlines: string[] = [];
    for (const item of news) {
      const story = (item as Record<string, unknown> | null)?.["story"];
      if (typeof story !== "string") continue;
      const text = stripCaptionWords(plainText(story));
      // Gentle only, the rest in feed order (spec paper-choices).
      if (text.length > 0 && isGentle(text)) headlines.push(text);
      if (headlines.length === 3) break;
    }
    const events: Array<{ year: number; text: string }> = [];
    const otd = j["onthisday"];
    if (Array.isArray(otd)) {
      for (const item of otd) {
        const o = item as Record<string, unknown> | null;
        const text = typeof o?.["text"] === "string" ? stripCaptionWords(plainText(o["text"])) : "";
        const year = o?.["year"];
        if (text.length > 0 && isGentle(text) && typeof year === "number" && Number.isInteger(year)) events.push({ year, text });
      }
    }
    // Fewer than two gentle headlines: fill from "On this day" of the same feed, after the item the On this day section prints.
    for (const e of events.slice(1)) {
      if (headlines.length >= 2) break;
      headlines.push(e.text);
    }
    if (headlines.length === 0) return { ok: false };
    return { ok: true, day: { headlines, onThisDay: events[0] ?? null } };
  } catch {
    return { ok: false };
  }
}

export function newsLines(day: NewsDay, columns: number, age: string | null): string[] {
  return [
    ...day.headlines.map((h) => shortenHeadline(h, columns)),
    ...(age === null ? [] : [`News as it was ${age} ago.`]),
    WORDS.newsCredit,
  ];
}

/** News saved before the filter existed is filtered again when the paper is built. */
export const gentleDay = (day: NewsDay): NewsDay => ({
  headlines: day.headlines.filter(isGentle),
  onThisDay: day.onThisDay !== null && isGentle(day.onThisDay.text) ? day.onThisDay : null,
});

export function onThisDayLine(item: { year: number; text: string }): string {
  return `On this day in ${item.year}: ${item.text}`;
}
