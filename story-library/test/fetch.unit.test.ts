import { describe, expect, it } from "vitest";
import { runFetch } from "../src/commands/fetch.js";
import type { Pick } from "../src/types.js";
import { fakeFetch } from "./fakes/fetch.js";
import { fakeIo } from "./fakes/io.js";
import { fakeRecord } from "./fakes/records.js";

const URL1 = "https://mirror.example/1.txt";
const URL2 = "https://backup.example/1.txt";
const FILE = [
  "Front matter",
  "THE TALE",
  "",
  "  Once upon a",
  "  time there was a caf\u00e9.",
  "",
  "[Illustration: a cafe]",
  "",
  "The end.",
  "",
  "NEXT TALE",
  "More.",
].join("\r\n");

const base = fakeRecord();
const pick: Pick = {
  id: "fake-id",
  title: "The Tale",
  author: "Ann Author",
  translator: null,
  selection: "first",
  order: 1,
  mark: "neither",
  markReason: "No. A tale.",
  ebook: 1,
  urls: [URL1, URL2],
  start: { line: "THE TALE", occurrence: 1 },
  end: { line: "NEXT TALE", occurrence: 1 },
  facts: { ...base.facts, translatorDied: null },
};
const PATH = "story-library/src/data/stories/fake-id.ts";
const TEXT = "Once upon a time there was a caf\u00e9.\n\nThe end.";
const NO_ACCENT_FONT = new Set([..."abcdefghijklmnopqrstuvwxyz ABCDEFGHIJKLMNOPQRSTUVWXYZ.\n"]);

describe("runFetch", () => {
  it("writes the record with the hand-made text, hashes and unprintable list", async () => {
    const io = fakeIo({ data: { picks: [pick] }, font: NO_ACCENT_FONT });
    const fetch = fakeFetch({ [URL1]: FILE });
    expect(await runFetch(["fake-id"], io, fetch)).toBe(0);
    const written = io.written.get(PATH) as string;
    expect(written).toContain(`text: ${JSON.stringify(TEXT)},`);
    expect(written).toContain(`textHash: "${io.sha256(TEXT)}",`);
    expect(written).toContain(`fileSha256: "${io.sha256(FILE)}",`);
    expect(written).toContain('"U+00E9",');
    expect(io.cache.get("1.txt")).toBe(FILE);
  });

  it("reuses the cached file and calls fetch zero times", async () => {
    const io = fakeIo({ data: { picks: [pick] }, cache: { "1.txt": FILE } });
    const fetch = fakeFetch({});
    expect(await runFetch(["fake-id"], io, fetch)).toBe(0);
    expect(fetch.calls).toEqual([]);
    expect(io.cacheWrites).toEqual([]);
  });

  it("tries the second URL when the first fails", async () => {
    const io = fakeIo({ data: { picks: [pick] } });
    const fetch = fakeFetch({ [URL2]: FILE });
    expect(await runFetch(["fake-id"], io, fetch)).toBe(0);
    expect(fetch.calls).toEqual([URL1, URL2]);
  });

  it("writes nothing when every URL fails, and names the story and the URLs", async () => {
    const io = fakeIo({ data: { picks: [pick] } });
    expect(await runFetch(["fake-id"], io, fakeFetch({}))).toBe(1);
    expect(io.written.size).toBe(0);
    const out = io.printed.join("\n");
    expect(out).toContain("fake-id");
    expect(out).toContain(URL1);
    expect(out).toContain(URL2);
  });

  it("writes nothing for a missing marker, a reversed pair, or a text over 1,250 words", async () => {
    for (const changed of [{ start: { line: "NOPE", occurrence: 1 } }, { start: pick.end, end: pick.start }]) {
      const io = fakeIo({ data: { picks: [{ ...pick, ...changed }] }, cache: { "1.txt": FILE } });
      expect(await runFetch(["fake-id"], io, fakeFetch({}))).toBe(1);
      expect(io.written.size).toBe(0);
    }
    const long = ["THE TALE", Array.from({ length: 1251 }, (_, i) => `w${i}`).join(" "), "NEXT TALE"].join("\n");
    const io = fakeIo({ data: { picks: [pick] }, cache: { "1.txt": long } });
    expect(await runFetch(["fake-id"], io, fakeFetch({}))).toBe(1);
    expect(io.written.size).toBe(0);
    expect(io.printed.join("\n")).toContain("1251 words, over the limit of 1250");
  });

  it("keeps the text and lists the character when the font lacks one", async () => {
    const io = fakeIo({ data: { picks: [pick] }, cache: { "1.txt": FILE }, font: NO_ACCENT_FONT });
    await runFetch(["fake-id"], io, fakeFetch({}));
    const written = io.written.get(PATH) as string;
    expect(written).toContain(JSON.stringify(TEXT));
    expect(written).toContain("U+00E9");
  });

  it("does not overwrite a different stored text without --replace", async () => {
    const stored = fakeRecord({ id: "fake-id", text: "Old text." });
    const io = fakeIo({ data: { picks: [pick], records: [stored] }, cache: { "1.txt": FILE } });
    expect(await runFetch(["fake-id"], io, fakeFetch({}))).toBe(1);
    expect(io.written.size).toBe(0);
    expect(io.printed.join("\n")).toContain("Every review of this story will lapse");
    const again = fakeIo({ data: { picks: [pick], records: [stored] }, cache: { "1.txt": FILE } });
    expect(await runFetch(["fake-id", "--replace"], again, fakeFetch({}))).toBe(0);
    expect(again.written.has(PATH)).toBe(true);
  });

  it("runs every pick with --all", async () => {
    const second: Pick = { ...pick, id: "second" };
    const io = fakeIo({ data: { picks: [pick, second] }, cache: { "1.txt": FILE } });
    expect(await runFetch(["--all"], io, fakeFetch({}))).toBe(0);
    expect([...io.written.keys()].sort()).toEqual([
      "story-library/src/data/stories/fake-id.ts",
      "story-library/src/data/stories/second.ts",
    ]);
  });
});
