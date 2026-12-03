// Prints the generated parts of NOTICE: the public domain material and the installed packages.
// Run: node --import ./kit/core/scripts/register.mjs tools/notice/generate.ts > /tmp/notice-parts.txt
// Then paste the output under the marker line in NOTICE. Nothing reads this at runtime.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { STORIES } from "../../story-library/src/data/index.js";
import { PICTURES } from "../../story-library/src/data/pictures.js";
import { RIDDLES } from "../../apps/brief/src/receipt/extras/riddles.js";
import { CARDS } from "../../apps/brief/src/receipt/extras/cards.js";
import { SAYINGS } from "../../apps/brief/src/receipt/extras/sayings.js";

const out: string[] = [];
const group = <T>(items: readonly T[], key: (t: T) => string): Map<string, T[]> => {
  const m = new Map<string, T[]>();
  for (const i of items) m.set(key(i), [...(m.get(key(i)) ?? []), i]);
  return m;
};

out.push("Story texts (public domain, from Project Gutenberg)", "-----------------------------------------------------");
out.push("Each text is word for word from the Project Gutenberg file named, read from the mirror shown in", "story-library/src/data/stories/. Each author and translator died before 1956 and each edition came out", "before 1931. Grouped by edition.", "");
for (const [edition, list] of group(STORIES, (s) => s.facts.editionLabel + " | Gutenberg ebook " + s.source.ebook)) {
  const [label, ebook] = edition.split(" | ");
  const s0 = list[0]!;
  const authors = [...new Set(list.flatMap((s) => s.facts.authors.map((a) => a.name)))].join(", ");
  const tr = [...new Set(list.map((s) => s.translator).filter(Boolean))].join(", ");
  out.push(`${label}. ${ebook}. Author: ${authors}.${tr ? ` Translator: ${tr}.` : ""}`);
  out.push(`  https://www.gutenberg.org/ebooks/${s0.source.ebook}`);
  out.push(`  Stories: ${list.map((s) => s.title).join("; ")}.`, "");
}

out.push("Pictures (public domain)", "------------------------");
out.push("One picture per story, each checked by pictureProblems (artist died before 1956, first published before 1931).", "Artist, year, publication and the page that shows the source, by story id.", "");
for (const p of PICTURES) {
  const also = p.alsoCredited?.map((a) => a.name).join(", ");
  out.push(`${p.id}: ${p.artist} (died ${p.artistDied}), ${p.firstPublished}, ${p.publication}.${also ? ` Engraved by ${also}.` : ""}`);
  out.push(`  ${p.sourceUrl}`);
}
out.push("");

out.push("Riddles (traditional or written for the project)", "------------------------------------------------");
out.push(`${RIDDLES.length} short riddles in apps/brief/src/receipt/extras/riddles.ts, each marked traditional (common oral tradition) or new (written for the project). None is copied from a modern book or website.`, "");
out.push("Tarot card meanings and sayings (public domain books)", "-----------------------------------------------------");
out.push("Card meanings and sayings are copied word for word. None is written by the project. Page and link for each item are in", "apps/brief/src/receipt/extras/.", "");
for (const [k, list] of group(CARDS, (c) => `${c.book} by ${c.author}, ${c.year}`)) out.push(`Card meanings (${list.length}): ${k}.`, `  e.g. ${list[0]!.link}`, "");
for (const [k, list] of group(SAYINGS, (c) => `${c.book}, ed. ${c.editor}, ${c.year}`)) out.push(`Sayings (${list.length}) from Poor Richard's Almanacks 1733 to 1758: ${k}.`, `  e.g. ${list[0]!.link}`, "");

out.push("Installed packages, by licence", "------------------------------");
out.push("Every package in node_modules/.pnpm, including packages pulled in by the ones listed above.", "Read from each package's own package.json 'license' field.", "");
const pnpm = "node_modules/.pnpm";
const pk = new Map<string, string[]>();
for (const d of readdirSync(pnpm)) {
  const m = d.replace(/\(.*$/, "").match(/^(.*)@([^@]+)$/);
  if (!m || d.startsWith(".")) continue;
  const name = m[1]!.replace("+", "/");
  const f = `${pnpm}/${d}/node_modules/${name}/package.json`;
  if (!existsSync(f)) continue;
  const j = JSON.parse(readFileSync(f, "utf8")) as { version: string; license?: string | { type: string } };
  const lic = typeof j.license === "string" ? j.license : (j.license?.type ?? "unknown");
  pk.set(lic, [...(pk.get(lic) ?? []), `${name} ${j.version}`]);
}
for (const [lic, names] of [...pk].sort((a, b) => b[1].length - a[1].length)) {
  out.push(`${lic} (${names.length}):`, "  " + [...new Set(names)].sort().join(", "), "");
}
console.log(out.join("\n"));
