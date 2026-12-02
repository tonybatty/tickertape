import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const research = (name: string): string => readFileSync(new URL(`../../docs/research/${name}`, import.meta.url), "utf8");

// A small CSV reader: fields in double quotes may hold commas and doubled quotes.
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i] as string;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const [header, ...rows] = parseCsv(research("story-candidates.csv"));
const col = (name: string): number => (header as string[]).indexOf(name);

describe("the research files", () => {
  it("has the columns mark and mark_reason, and no ghost column", () => {
    expect(header).toEqual(["id", "title", "author", "translator", "edition", "gutenberg", "words", "shelf", "mark", "mark_reason", "pick"]);
  });

  it("marks every candidate ghost, dark or neither, with one line of at most 200 characters", () => {
    expect(rows.length).toBeGreaterThan(380);
    for (const r of rows) {
      expect(r, String(r[0])).toHaveLength(11);
      expect(["ghost", "dark", "neither"], String(r[0])).toContain(r[col("mark")]);
      const reason = r[col("mark_reason")] as string;
      expect(reason.trim(), String(r[0])).not.toBe("");
      expect(reason.length, String(r[0])).toBeLessThanOrEqual(200);
      expect(reason, String(r[0])).not.toMatch(/[\r\n]/);
    }
  });

  it("has unique ids and word counts that fit the shelf in the row", () => {
    const ids = rows.map((r) => r[0] as string);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of rows) {
      const words = Number(r[col("words")]);
      const shelf = Number(r[col("shelf")]);
      expect(shelf, String(r[0])).toBe(words <= 250 ? 1 : words <= 750 ? 3 : 5);
    }
  });

  it("has thirty first choices, ten on each shelf, and four dark tales on each", () => {
    const firsts = rows.filter((r) => r[col("pick")] === "first");
    expect(firsts).toHaveLength(30);
    for (const shelf of [1, 3, 5]) {
      const onShelf = firsts.filter((r) => Number(r[col("shelf")]) === shelf);
      expect(onShelf, `shelf ${shelf}`).toHaveLength(10);
      expect(onShelf.filter((r) => r[col("mark")] !== "neither").length, `shelf ${shelf}`).toBeGreaterThanOrEqual(4);
    }
    expect(rows.filter((r) => r[col("pick")] === "reserve")).toHaveLength(14);
  });

  it("leaves 'Fat and Thin' out and never picks it", () => {
    const fat = rows.find((r) => r[0] === "chekhov-fat-and-thin");
    expect(fat?.[col("pick")]).toBe("no (excluded)");
  });

  it("lists the stories of the new editions that fit a shelf, and says what was left out", () => {
    const ids = new Set(rows.map((r) => r[0] as string));
    for (const id of ["bierce-present-at-a-hanging", "bierce-an-arrest", "hearn-oshidori", "hearn-diplomacy", "saki-the-open-window"]) {
      expect(ids.has(id), id).toBe(true);
    }
    const ashmore = rows.find((r) => r[0] === "bierce-charles-ashmores-trail");
    expect(ashmore?.[col("pick")]).toMatch(/^no \(left out: /);
    expect(rows.some((r) => String(r[0]).startsWith("hearn-hi-mawari") || String(r[0]).startsWith("hearn-horai"))).toBe(false);
  });

  it("has a markers row for each pick, with a full hash and the marker lines", () => {
    const markers = JSON.parse(research("story-candidates.markers.json")) as { id: string; hash: string; words: number; sel: string }[];
    const picks = rows.filter((r) => r[col("pick")] === "first" || r[col("pick")] === "reserve");
    expect(markers).toHaveLength(picks.length);
    for (const p of picks) {
      const m = markers.find((x) => x.id === p[0]);
      expect(m, String(p[0])).toBeDefined();
      expect(m?.hash, String(p[0])).toMatch(/^[0-9a-f]{64}$/);
      expect(m?.words, String(p[0])).toBe(Number(p[col("words")]));
      expect(m?.sel, String(p[0])).toBe(p[col("pick")]);
    }
  });

  it("says in the text that the 1 minute shelf has no ghost story, and lists the shortest ghost stories", () => {
    const md = research("story-candidates.md");
    expect(md).toContain("The 1 minute shelf has no ghost story");
    const ghosts = rows.filter((r) => r[col("mark")] === "ghost").sort((a, b) => Number(a[col("words")]) - Number(b[col("words")]));
    expect(Number(ghosts[0]?.[col("shelf")])).toBeGreaterThan(1);
    expect(md).toContain(`\`${String(ghosts[0]?.[0])}\`: ${String(ghosts[0]?.[col("words")])} words`);
  });

  it("gives an https source for the death year and the edition of each new author", () => {
    const md = research("story-candidates.md");
    for (const url of [
      "https://en.wikipedia.org/wiki/Ambrose_Bierce",
      "https://archive.org/details/cansuchthings00bierrich",
      "https://en.wikipedia.org/wiki/Lafcadio_Hearn",
      "https://en.wikipedia.org/wiki/Kwaidan:_Stories_and_Studies_of_Strange_Things",
      "https://en.wikipedia.org/wiki/Saki",
      "https://en.wikipedia.org/wiki/Beasts_and_Super-Beasts",
    ]) {
      expect(md, url).toContain(url);
    }
  });
});
