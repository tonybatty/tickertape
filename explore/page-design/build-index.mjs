// Writes index.html beside this file. Open it from disk: the pictures are relative files in shots/.
import { writeFileSync } from "node:fs";

const pages = [
  {
    id: "paper",
    title: "The Morning Paper",
    note: "Judge look (Daily Haunt on). Weather and news from the test fakes. Laptop 1366x768, phone 390x844 (phone pictures at 2x).",
    before: { name: "Today", line: "The page as it is on master." },
    A: {
      name: "Paper First",
      line: "The paper is the first thing on every screen, and the form becomes desk objects: a place tag, sticky-note to-dos, a notepad, a lamp switch.",
      bends: "Bends: on a phone the paper comes before the form (the roadmap puts the paper below the form), and the phone paper sits in a window about 60% of the screen high that scrolls inside (the design pass had moved away from an inner scroll). Print is a dock fixed at the foot on the laptop too.",
    },
    B: {
      name: "Clipboard Form",
      line: "The roadmap layout stays, and the form is one sheet on a clipboard with underlined fields. On a phone the sheet folds to the place and two lines, so the paper shows on the first screen.",
      bends: "Bends nothing. On a phone the to-dos, note, switch and length are one tap away, folded by default. Print is sticky in the sheet on a laptop and fixed on a phone.",
    },
  },
  {
    id: "site",
    title: "The site",
    note: "Hello receipt printed, then the page at the top. The code is the kit's own hello document, built by the site's own plugin from the copy of the file in each folder. The photo place is a marked empty box, no fake photo.",
    before: { name: "Today", line: "The page as it is on master." },
    A: {
      name: "Receipt Stage",
      line: "The receipt sits in the middle of the first screen with the two apps either side, and the code moves into a band under the fold with the steps and the photo place.",
      bends: "Bends nothing. On a phone the receipt comes first, then the two apps.",
    },
    B: {
      name: "Thermal Sheet",
      line: "A cream page in typewriter type, the apps as tear-off stubs on the left, the receipt and the photo place on the right, the code in a band below.",
      bends: "Bends nothing in the roadmap. It is a light page where the real site is all dark, so the site's contrast test, which assumes light text on dark, would need rewriting. The printer stays dark.",
    },
  },
  {
    id: "gallery",
    title: "The gallery",
    note: "Both versions use the real kit drawing, the same canvases and the same piece list. Laptop 1366x768, phone 390x844.",
    before: { name: "Today", line: "The page as it is on master." },
    A: {
      name: "Contact Sheet",
      line: "Every piece is a card holding both looks, and the cards fill three columns like a wall.",
      bends: "Bends nothing. Both looks are always visible.",
    },
    B: {
      name: "Look Switch",
      line: "A sticky switch shows one look at a time (Halloween first) in an aligned three-column grid. Both is one tap away.",
      bends: "Bends nothing in the roadmap. The Everyday look is hidden until the switch is changed. The switch is CSS only, no script.",
    },
  },
];

const shots = [
  ["laptop", "first", "Laptop, first screen"],
  ["phone", "first", "Phone, first screen"],
  ["laptop", "full", "Laptop, whole page"],
  ["phone", "full", "Phone, whole page"],
];

const cell = (page, key, v) => {
  const info = page[key];
  const imgs = shots
    .map(([size, kind, label]) => {
      const src = `shots/${page.id}-${key}-${size}-${kind}.png`;
      return `<figure class="${size} ${kind}"><figcaption>${label}</figcaption><a href="${src}"><img src="${src}" alt="${page.title}, ${info.name}, ${label}" loading="lazy"></a></figure>`;
    })
    .join("\n");
  return `<div class="col"><h3>${key === "before" ? "Before" : key}: ${info.name}</h3><p>${info.line}</p>${info.bends ? `<p class="bends">${info.bends}</p>` : ""}${imgs}</div>`;
};

const body = pages
  .map((page) => `<section id="${page.id}"><h2>${page.title}</h2><p class="note">${page.note}</p><div class="row">${["before", "A", "B"].map((k) => cell(page, k)).join("\n")}</div></section>`)
  .join("\n");

writeFileSync(
  new URL("index.html", import.meta.url),
  `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tickertape page design: two versions of three pages</title>
<style>
body{margin:0;font:15px/1.5 system-ui,sans-serif;background:#171220;color:#f1eadc}
main{max-width:112rem;margin:0 auto;padding:1rem 1.25rem 3rem}
h1{margin:0}h2{margin:2.5rem 0 .25rem;color:#f08a24;font-size:1.6rem}
h3{margin:0 0 .25rem;font-size:1.1rem}
nav a,a{color:#ffb36b}
.note{margin:0 0 1rem;opacity:.8}
.row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.25rem;align-items:start}
.col{background:#241733;border:1px solid #5b4a6b;border-radius:8px;padding:.9rem}
.col>p{margin:.2rem 0}
.bends{font-size:.9rem;color:#f6df7a}
figure{margin:1rem 0 0}
figcaption{font-size:.85rem;opacity:.8;margin-bottom:.2rem}
img{display:block;width:100%;height:auto;border:1px solid #5b4a6b;background:#fff}
figure.phone img{max-width:210px}
figure.full{max-height:34rem;overflow:auto;border:1px solid #5b4a6b}
figure.full figcaption{position:sticky;top:0;background:#241733}
@media (max-width:900px){.row{grid-template-columns:1fr}}
</style></head><body><main>
<h1>Tickertape page design</h1>
<p>Mockups only, on branch <code>explore/page-design</code>. Nothing here is built into the apps or the site. Click a picture to open it at full size. Whole-page pictures scroll inside their box.</p>
<nav><a href="#paper">Morning Paper</a> · <a href="#site">Site</a> · <a href="#gallery">Gallery</a></nav>
${body}
</main></body></html>
`,
);
console.log("index.html written");
