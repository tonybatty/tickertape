import { unprintableCharacters } from "../printable.js";
import { serialiseStory } from "../store.js";
import { extractLines, makeText } from "../text.js";
import type { Pick, StoryRecord } from "../types.js";
import { SHELF_LIMITS, countWords, shelfFor } from "../words.js";
import { STORIES_FOLDER, type Io } from "./io.js";

const MAX_WORDS = SHELF_LIMITS[5];

type FetchText = (url: string) => Promise<string>;

/** Reads the Gutenberg file for a pick: from the cache if it is there, else from the first URL that answers. */
async function readSource(
  pick: Pick,
  io: Io,
  fetchText: FetchText,
): Promise<{ ok: true; file: string; url: string } | { ok: false }> {
  const name = `${pick.ebook}.txt`;
  const cached = io.readCache(name);
  if (cached !== null) return { ok: true, file: cached, url: pick.urls[0] as string };
  for (const url of pick.urls) {
    try {
      const file = await fetchText(url);
      io.writeCache(name, file);
      return { ok: true, file, url };
    } catch {
      // Try the next URL.
    }
  }
  io.print(`Could not read the file for ${pick.id}. Tried: ${pick.urls.join(", ")}`);
  io.print("  1. Check the network, or whether Project Gutenberg is down.");
  io.print(`  2. Run pnpm stories:fetch ${pick.id} again.`);
  return { ok: false };
}

async function fetchOne(pick: Pick, replace: boolean, io: Io, fetchText: FetchText): Promise<boolean> {
  const source = await readSource(pick, io, fetchText);
  if (!source.ok) return false;
  const extracted = extractLines(source.file, pick.start, pick.end);
  if (!extracted.ok) {
    io.print(`${pick.id}: ${extracted.message}`);
    return false;
  }
  const text = makeText(extracted.lines);
  const words = countWords(text);
  if (words > MAX_WORDS) {
    io.print(
      `${pick.id}: the text has ${words} words, over the limit of ${MAX_WORDS}. Nothing was written. Leave this story out. Never trim it.`,
    );
    return false;
  }
  const textHash = io.sha256(text);
  const existing = io.data().records.find((r) => r.id === pick.id);
  if (existing !== undefined && existing.textHash !== textHash && !replace) {
    io.print(`${pick.id}: a stored text exists and this one differs. Nothing was written.`);
    io.print("  Run again with --replace to overwrite it. Every review of this story will lapse.");
    return false;
  }
  const record: StoryRecord = {
    id: pick.id,
    title: pick.title,
    author: pick.author,
    translator: pick.translator,
    selection: pick.selection,
    order: pick.order,
    ghost: pick.ghost,
    ghostReason: pick.ghostReason,
    text,
    textHash,
    unprintable: unprintableCharacters(text, io.fontCharacters()),
    source: {
      ebook: pick.ebook,
      urlRead: source.url,
      fileSha256: io.sha256(source.file),
      start: pick.start,
      end: pick.end,
    },
    facts: pick.facts,
  };
  io.writeFile(`${STORIES_FOLDER}/${pick.id}.ts`, serialiseStory(record));
  io.print(`${pick.id}: ${words} words, shelf ${shelfFor(words)}, hash ${textHash}`);
  io.print(`  ${text.slice(0, 80).replace(/\n/g, " ")}`);
  return true;
}

/** Reads each ebook once and stores each story's text unchanged. The network call is passed in. */
export async function runFetch(argv: readonly string[], io: Io, fetchText: FetchText): Promise<0 | 1> {
  const replace = argv.includes("--replace");
  const all = argv.includes("--all");
  const ids = argv.filter((a) => !a.startsWith("--"));
  if (!all && ids.length === 0) {
    io.print("Say which story to fetch, as in: pnpm stories:fetch <id>, or use --all. Nothing was changed.");
    return 1;
  }
  const picks = io.data().picks;
  const chosen = all ? picks : ids.map((id) => picks.find((p) => p.id === id));
  let ok = true;
  for (let i = 0; i < chosen.length; i += 1) {
    const pick = chosen[i];
    if (pick === undefined) {
      io.print(`There is no pick with the id "${ids[i]}". Nothing was written for it.`);
      ok = false;
      continue;
    }
    if (!(await fetchOne(pick, replace, io, fetchText))) ok = false;
  }
  return ok ? 0 : 1;
}
