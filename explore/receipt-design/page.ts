// Writes index.html from output/results.json. The page opens from disk: relative PNG files, no script, no network.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HERE } from "./lib.js";

interface Res { subject: "paper" | "story"; width: 80 | 58; id: string; file: string; lengthCm: number; worst: number }
interface Pic { file: string; title: string; note: string; worst: number; w: number; h: number }
const data = JSON.parse(readFileSync(join(HERE, "output", "results.json"), "utf8")) as { results: Res[]; pics: Pic[]; moon: { phase: string; lit: number } };
const pct = (n: number): string => `${(n * 100).toFixed(1)}%`;
const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const NAMES: Record<string, string> = { before: "Today", clear: "Clear Page", picture: "Picture Book", display: "Black Letter" };
const LINES: Record<"paper" | "story", Record<string, string>> = {
  paper: {
    before: "The receipt the app prints now.",
    clear: "Space above every section, a 2 to 3 mm margin, size-2 facts for weather and sun, a bar chart, credits in the small face at the foot. Kit features only.",
    picture: "Adds drawn pictures: weather cloud, sun arc, moon phase, ghost, bunting, drawn rules, and inverse tab headings.",
    display: "Adds new type: blackletter masthead, 32 by 64 figures, 16 by 32 headings and lead headline, double rules.",
  },
  story: {
    before: "The receipt the story dispenser prints now.",
    clear: "A larger title, a margin, space between the parts, the epigraph set apart, credits in the small face. Kit features only.",
    picture: "Adds a cherry tree above the title, bunting, drawn rules between paragraphs, a ghost rule and lace edge at the end.",
    display: "Adds new type: blackletter masthead and title, 16 by 32 byline and epigraph, a 32 by 64 initial.",
  },
};
const GROUPS: ["paper" | "story", 80 | 58, string][] = [
  ["paper", 80, "The Morning Paper, 80 mm (576 dots)"],
  ["paper", 58, "The Morning Paper, 58 mm (384 dots)"],
  ["story", 80, "Ghost story, Jiu-Roku-Zakura, 80 mm (576 dots)"],
  ["story", 58, "Ghost story, Jiu-Roku-Zakura, 58 mm (384 dots)"],
];

const strips = GROUPS.map(([subject, width, title]) => {
  const cols = ["before", "clear", "picture", "display"].map((id) => {
    const r = data.results.find((x) => x.subject === subject && x.width === width && x.id === id)!;
    return `<figure><figcaption><b>${id === "before" ? "Before: " : ""}${NAMES[id]}</b><span>${esc(LINES[subject][id]!)}</span><small>${r.lengthCm} cm long. Worst 20 mm window ${pct(r.worst)} ink.</small></figcaption><a href="output/${r.file}"><img src="output/${r.file}" alt="${esc(title)}: ${NAMES[id]}" width="${width === 80 ? 576 : 384}"></a></figure>`;
  });
  return `<section><h2>${esc(title)}</h2><div class="strip">${cols.join("")}</div></section>`;
}).join("\n");

const picRows = data.pics
  .map((p) => `<tr><td><img src="output/${p.file}" alt="${esc(p.title)}" width="${Math.min(p.w, 300)}"></td><td><b>${esc(p.title)}</b><br>${esc(p.note)}</td><td>${p.w} by ${p.h}</td><td class="n">${pct(p.worst)}</td></tr>`)
  .join("\n");

const html = `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><title>Tickertape receipt design mockups</title>
<style>
body{font:15px/1.5 system-ui,sans-serif;margin:24px;color:#111;background:#f4f1ea}
h1{margin:0 0 4px}h2{margin:36px 0 8px;border-bottom:2px solid #111}
.strip{display:flex;gap:24px;overflow-x:auto;padding-bottom:12px;align-items:flex-start}
figure{margin:0;flex:none}figcaption{max-width:380px;min-height:150px;margin-bottom:8px}
figcaption b{display:block;font-size:18px}figcaption span{display:block}figcaption small{display:block;color:#555}
img{image-rendering:pixelated;background:#fff;border:1px solid #bbb;display:block}
table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:6px 10px;vertical-align:top;text-align:left}td.n{text-align:right;font-variant-numeric:tabular-nums}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:24px}
code{background:#e8e3d6;padding:0 4px}
</style></head><body>
<h1>Tickertape receipts: design mockups</h1>
<p>Mockups only. Nothing here is built into the kit or the apps. Each picture is 1 dot per pixel (8 dots per mm); scroll sideways. Click one to open the PNG.
Every receipt goes through the kit's own <code>expand</code>, <code>layout</code>, <code>render</code> and <code>pngDriver</code>, so these are real dots.
The kit has no inverse text, no per-line small face, no larger face, no display face and no margin option. Those parts were drawn here as 1-bit bitmaps at 8 dots per mm and given to the kit as ordinary <code>image</code> parts at 1:1 (the way the sudoku is). The 2 to 3 mm margin is made by shifting the laid-out page. The weather and news are the test fixtures of 1 December 2026, shown for 2 December, and are samples. The "Today" columns are the apps' own builders with no changes. The new versions are not cut to a length budget.</p>
${strips}

<h2>Type findings</h2>
<div class="cols"><div>
<p><b>Spleen has real larger designs.</b> Upstream <a href="https://github.com/fcambus/spleen">fcambus/spleen</a> (version 2.3.0) ships 5x8, 6x12, 8x16, 12x24, 16x32 and 32x64 as BDF, with the same 1,022 characters in each. Licence: BSD 2-Clause, the same as the 12x24 and 8x16 already in the repo. Today's big text is the 12x24 body doubled to 24x48, which makes square, blocky steps. The mockups use the drawn 16x32 (headings, lead headline, byline) and 32x64 (weather and sun figures, story initial). Files: <code>fonts/spleen-16x32.bdf</code>, <code>fonts/spleen-32x64.bdf</code>, <code>fonts/LICENSE-spleen</code>.</p>
<p>Two things to know. The repo's <code>spleen-12x24.bdf</code> has 1,020 characters and upstream now has 1,022 (updated 2026-12-01). Spleen 32x64 has 12 empty rows under the baseline, so a figure is drawn 8 dots up to sit level with 16x32 text beside it.</p>
<p><b>Display face: UnifrakturCook Bold</b> (blackletter, for the masthead and the story title). <a href="https://github.com/google/fonts/tree/main/ofl/unifrakturcook">Source</a>. Licence: SIL Open Font License 1.1 (<code>fonts/OFL-UnifrakturCook.txt</code>), Reserved Font Name "UnifrakturCook", so the repo may ship the TTF and the rasterised PNGs unmodified. Rasterised at print size by <code>display-face.py</code> (Pillow, no anti-aliasing): masthead 69 px high at 80 mm and 44 px at 58 mm, story title 64 and 49 px. It stays legible at 1 bit above about 30 px. IM Fell Double Pica (also OFL) was tried and dropped, because its thin serifs break up at 1 bit. Glyph coverage was tested only for plain ASCII, so check any title with accents before shipping.</p>
</div><div>
<h3>What a proportional story face would cost</h3>
<p><b>Estimate, not measured: about 1,000 lines and 2 days for a story-only version, 3,000 to 4,000 lines changed and about a week for a face everywhere.</b></p>
<ul>
<li><code>layout/metrics.ts</code>: <code>columns = floor(width / cellWidth)</code> is the one rule everything reads. A proportional line needs a width measure in dots instead, and every caller of <code>columns</code> changes.</li>
<li><code>layout/text.ts</code> and <code>truncate.ts</code>: wrapping counts characters. It must add glyph widths, break at spaces and hyphens, and truncate by dots.</li>
<li><code>layout/table.ts</code>, <code>table-columns.ts</code>, <code>list.ts</code>: <code>minWidth</code>, markers, gaps and priorities are in cells and become dots.</li>
<li><code>layout/rows.ts</code>, <code>raster/text.ts</code>, <code>raster/render.ts</code>, <code>fonts/faces.ts</code>: a run is placed at <code>cell * cellWidth</code> and drawn on a grid. A face needs per-glyph advances, and bold and slant need per-glyph rules. <code>faceFor</code> matches by cell size and needs another key.</li>
<li>Components that use <code>columns</code>, <code>repeatTo</code> and <code>cells()</code>: masthead, ornament, sectionBar, field leader dots, barChart, stub, dropCap, tickList, callout, badge. Leader dots and rules would measure the gap in dots.</li>
<li>Apps and web: <code>shortenHeadline</code>, <code>wrapText</code>, the <code>chunkParagraph</code> limits, the length budget, and the <code>kit/web</code> reader text.</li>
<li>Tests: 77 test files mention <code>cellWidth</code> or <code>columns</code>. Properties such as "no line longer than columns" become "no line wider than the width", and every golden PNG changes.</li>
</ul>
<p>The cheaper route is one new part, for example <code>prose</code>, that lays out and draws its own paragraphs in dots and leaves every fixed-cell part alone. That covers story text. The cost is a second wrapping engine to keep in step with the first.</p>
</div></div>

<h2>Pictures, sources and the ink rule</h2>
<p>All pictures are drawn in code (<code>art.ts</code>), so there is no outside art and nothing to credit. <code>SOURCES.md</code> says so and lists the fonts. The rule: no 20 mm by 20 mm window (160 by 160 dots) over 85 per cent ink. The worst window is the 160 by 160 window with the most ink, found by sliding over the picture, with paper outside the picture counted as white. The moon today is ${esc(data.moon.phase)}, ${data.moon.lit} percent lit.</p>
<table><tr><th>Picture</th><th>What</th><th>Dots</th><th>Worst window</th></tr>
${picRows}
</table>
<p>The worst window of each whole receipt is in its caption above. The highest, about 29 per cent, is the sudoku grid and the QR code, which every version shares.</p>
</body></html>
`;
writeFileSync(join(HERE, "index.html"), html);
console.log("index.html written");
