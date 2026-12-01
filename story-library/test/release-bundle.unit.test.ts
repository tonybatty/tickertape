import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { describe, expect, it } from "vitest";
import { storyLibraryRelease } from "../scripts/release-plugin.js";
import { STORIES } from "../src/data/index.js";
import { REJECTIONS } from "../src/data/rejections.js";
import { REVIEWS } from "../src/data/reviews.js";
import { selectStories } from "../src/select.js";
import { fakeRecord, textOfWords } from "./fakes/records.js";

const LOAD = fileURLToPath(new URL("../src/load.ts", import.meta.url));

/** The longest run of at least 40 printable ASCII characters with no quote, backslash or line break. */
function probeOf(text: string): string {
  const runs = text.match(/[\x20-\x7e]{40,}/g) ?? [];
  const clean = runs.flatMap((run) => run.split(/['"`\\]/)).filter((r) => r.length >= 40);
  clean.sort((a, b) => b.length - a.length);
  const probe = clean[0];
  if (probe === undefined) throw new Error("no probe in text");
  return probe;
}

async function bundle(release: boolean): Promise<string> {
  const folder = mkdtempSync(join(tmpdir(), "story-bundle-"));
  const entry = join(folder, "entry.ts");
  writeFileSync(entry, `import { loadStories } from ${JSON.stringify(LOAD)};\nconsole.log(JSON.stringify(loadStories({ release: ${release} })));\n`);
  const result = await build({
    configFile: false,
    root: folder,
    logLevel: "silent",
    mode: "production",
    plugins: [storyLibraryRelease({ release })],
    build: { write: false, minify: false, lib: { entry, formats: ["es"], fileName: "out" } },
  });
  const outputs = Array.isArray(result) ? result : [result];
  return outputs
    .flatMap((o) => ("output" in o ? o.output : []))
    .map((chunk) => ("code" in chunk ? chunk.code : ""))
    .join("\n");
}

describe("release bundle", () => {
  const probes = new Map(STORIES.map((s) => [s.id, probeOf(s.text)]));
  const kept = new Set(selectStories({ records: STORIES, reviews: REVIEWS, rejections: REJECTIONS }, { release: true }).map((s) => s.id));

  it("holds the text of every released story and of no other when release is true", async () => {
    const code = await bundle(true);
    for (const [id, probe] of probes) expect(code.includes(probe), id).toBe(kept.has(id));
  }, 60000);

  it("holds the text of every story when release is false", async () => {
    const code = await bundle(false);
    for (const [id, probe] of probes) expect(code.includes(probe), id).toBe(true);
  }, 60000);

  it("keeps a reviewed story and empties the others, for a fake data set", () => {
    const a = fakeRecord({ id: "a", order: 1, text: textOfWords(10, "a") });
    const b = fakeRecord({ id: "b", order: 2, text: textOfWords(10, "b") });
    const review = { id: "a", reviewer: "T", date: "2026-12-02", textHash: a.textHash, ghost: a.ghost, ghostReason: a.ghostReason };
    const plugin = storyLibraryRelease({ release: true, data: { records: [a, b], reviews: [review], rejections: [] } });
    const forA = plugin.transform("", "/r/story-library/src/data/stories/a.ts") as string;
    const forB = plugin.transform("", "/r/story-library/src/data/stories/b.ts") as string;
    expect(forA).toContain(JSON.stringify(a.text));
    expect(forB).not.toContain(b.text);
    expect(forB).toContain('text: "",');
  });
});
