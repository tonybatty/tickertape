import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { appLink, siteAddress } from "../../../deploy/src/index.js";
import { SHELVES, loadStories } from "../../../../story-library/src/index.js";
import { ROOT, read, readme } from "./repo.js";

// Feature: finish-pages-readme, Properties 3 to 7. The README is true today. The page checks are in apps/brief/test/e2e/finish-g3.e2e.test.ts.

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const word = (n: number): string => WORDS[n] ?? String(n);
const section = (heading: string): string => {
  const text = readme();
  const at = text.indexOf(`## ${heading}\n`);
  expect(at, heading).toBeGreaterThan(-1);
  return text.slice(at + heading.length + 3).split(/\n## /)[0]!;
};
const normal = (text: string): string => text.replace(/\s+/g, " ");

/** The PNG width and height, read from its IHDR chunk. */
function pngSize(path: string): [number, number] {
  const bytes = readFileSync(join(ROOT, path));
  expect(bytes.subarray(1, 4).toString("latin1"), path).toBe("PNG");
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

describe("Property 3: The README opens with two real pictures", () => {
  // Feature: finish-pages-readme, Property 3
  // The pictures stand after For judges and its markers, and before How Kiro built this.
  const top = (): string => {
    const text = readme();
    const from = text.indexOf("## For judges");
    const to = text.indexOf("## How Kiro built this");
    expect(from).toBeGreaterThan(-1);
    expect(to).toBeGreaterThan(from);
    return text.slice(from, to);
  };
  const pictures = (): { alt: string; path: string }[] => [...top().matchAll(/!\[([^\]]*)\]\((docs\/images\/[^)]+)\)/g)].map((m) => ({ alt: m[1]!, path: m[2]! }));

  it("shows the Morning Paper printing and the Story dispenser with a story out, after For judges and before How Kiro built this", () => {
    const found = pictures();
    // Amended by docs-round7, Requirement 6: four pictures, the site and the Daily Haunt added.
    expect(found.map((p) => p.path)).toEqual(["docs/images/site-first.png", "docs/images/story-dispenser-story-out.png", "docs/images/morning-paper-printing.png", "docs/images/daily-haunt-printing.png"]);
    expect(found[0]!.alt).toMatch(/site/);
    expect(found[1]!.alt).toMatch(/Story dispenser/);
    expect(found[2]!.alt).toMatch(/Morning Paper/);
    expect(found[3]!.alt).toMatch(/Daily Haunt/);
  });

  // Amended by readme-hero-and-titles, Requirement 1: one more picture, at the very top under the title, outside For judges.
  it("shows the hero picture right under the title, and no other picture before For judges", () => {
    const text = readme();
    const before = text.slice(0, text.indexOf("## For judges"));
    expect([...before.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)].map((m) => [m[1], m[2]])).toEqual([
      ["Tickertape: a story printed on a receipt printer from a web page", "docs/images/tickertape-readme-hero-1600x800.png"],
    ]);
    expect(text.startsWith("# Tickertape\n\n![")).toBe(true);
    expect(pngSize("docs/images/tickertape-readme-hero-1600x800.png")).toEqual([1600, 800]);
  });

  it("takes each picture at 1920 by 1080", () => {
    for (const p of pictures()) expect(pngSize(p.path), p.path).toEqual([1920, 1080]);
  });

  it("has the script that makes them", () => {
    expect(existsSync(join(ROOT, "site/scripts/readme-shots.ts"))).toBe(true);
  });
});

describe("Property 4: The release counts are true", () => {
  // Feature: finish-pages-readme, Property 4
  const reviewed = loadStories({ release: true });
  const perShelf = SHELVES.map((shelf) => reviewed.filter((story) => story.shelf === shelf).length);

  it("has the same count on every shelf, and says so", () => {
    expect(new Set(perShelf).size).toBe(1);
    const text = normal(readme());
    expect(text).toContain(`release build ships ${word(reviewed.length)} reviewed stories, ${word(perShelf[0]!)} on each shelf`);
  });

  it("no longer says that no story has been reviewed", () => {
    expect(readme()).not.toMatch(/No story has been reviewed/i);
  });
});

describe("Property 5: The site pages are linked", () => {
  // Feature: finish-pages-readme, Property 5
  it("links the playground and the gallery from the README, and their pages exist", () => {
    const text = readme();
    expect(text).toContain("(site/playground/index.html)");
    expect(text).toContain("(site/gallery/index.html)");
    expect(text).toContain("/tickertape/playground/");
    expect(text).toContain("/tickertape/gallery/");
    expect(existsSync(join(ROOT, "site/playground/index.html"))).toBe(true);
    expect(existsSync(join(ROOT, "site/gallery/index.html"))).toBe(true);
  });

  it("links both from the site footer and from nowhere else in the home page", () => {
    const html = read("site/index.html");
    const footer = /<footer[^>]*>[\s\S]*<\/footer>/.exec(html)![0];
    expect(footer).toContain("%LINK_PLAYGROUND%");
    expect(footer).toContain("%LINK_GALLERY%");
    expect(html.replace(footer, "")).not.toMatch(/LINK_PLAYGROUND|LINK_GALLERY/);
  });
});

describe("Property 6: No two dev ports are the same", () => {
  // Feature: finish-pages-readme, Property 6
  const CONFIGS = [
    { name: "site", file: "site/vite.config.ts", dev: 5173, preview: 4173 },
    { name: "stories", file: "apps/stories/vite/plugin.ts", dev: 5174, preview: 4174 },
    { name: "brief", file: "apps/brief/vite.config.ts", dev: 5175, preview: 4175 },
  ];
  const portOf = (source: string, key: "server" | "preview"): { port: number; strict: boolean } | null => {
    const match = new RegExp(`${key}: \\{([^}]*)\\}`).exec(source);
    if (match === null) return null;
    const port = /port: (\d+)/.exec(match[1]!);
    return port === null ? null : { port: Number(port[1]), strict: /strictPort: true/.test(match[1]!) };
  };

  it("sets a strict server port and preview port in each config, none repeated", () => {
    const all: number[] = [];
    for (const config of CONFIGS) {
      const source = read(config.file);
      const server = portOf(source, "server");
      const preview = portOf(source, "preview");
      expect(server, `${config.file} server`).not.toBeNull();
      expect(preview, `${config.file} preview`).not.toBeNull();
      expect(server!.strict, `${config.file} server strictPort`).toBe(true);
      expect(preview!.strict, `${config.file} preview strictPort`).toBe(true);
      all.push(server!.port, preview!.port);
    }
    expect(new Set(all).size).toBe(all.length);
    expect(all).toHaveLength(6);
  });

  it("gives each dev address in the README with the port from its config", () => {
    const text = readme();
    for (const config of CONFIGS) {
      const source = read(config.file);
      expect(portOf(source, "server")!.port, config.name).toBe(config.dev);
      expect(portOf(source, "preview")!.port, config.name).toBe(config.preview);
      expect(text, config.name).toContain(`http://127.0.0.1:${config.dev}/tickertape/`);
      expect(text, config.name).toContain(`http://127.0.0.1:${config.preview}/tickertape/`);
    }
    expect(normal(text)).toMatch(/playground and the gallery are pages of the site/);
  });
});

describe("Property 7: The list, the details block and the note", () => {
  // Feature: finish-pages-readme, Property 7
  it("keeps the opening sentence and the write-up link, and lists seven things with links that exist", () => {
    const body = section("How Kiro built this");
    expect(body).toContain("(docs/kiro-writeup.md)");
    const items = body.split("\n").filter((line) => line.startsWith("- "));
    expect(items).toHaveLength(7);
    for (const topic of [/specs/i, /steering/i, /hooks/i, /reviewer/i, /MCP server/i, /Power/, /night records/i]) {
      expect(items.filter((item) => topic.test(item)), String(topic)).toHaveLength(1);
    }
    for (const item of items) {
      expect(item.replace(/\.$/, "").includes(". "), item).toBe(false);
      const links = [...item.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]!);
      expect(links.length, item).toBeGreaterThan(0);
      for (const link of links) expect(existsSync(join(ROOT, link)), link).toBe(true);
    }
  });

  it("holds both gallery sheets inside one collapsed All ten pieces block, after the story receipt", () => {
    const text = readme();
    const block = /<details>\s*<summary>All ten pieces<\/summary>([\s\S]*?)<\/details>/.exec(text);
    expect(block).not.toBeNull();
    expect(block![1]).toContain("docs/images/gallery-everyday-58mm.png");
    expect(block![1]).toContain("docs/images/gallery-halloween-58mm.png");
    expect(text.split("<details>")).toHaveLength(2);
    expect(text.indexOf("<details>")).toBeGreaterThan(text.indexOf("docs/images/story-58mm.png"));
    expect(text.slice(0, text.indexOf("<details>"))).not.toContain("docs/images/gallery-");
    expect(text.slice(text.indexOf("</details>"))).not.toContain("docs/images/gallery-");
  });

  it("credits Little Printer and Short Edition, says what is added, and claims no first", () => {
    const body = normal(section("Inspired by"));
    expect(body).toContain("BERG");
    expect(body).toContain("Little Printer");
    expect(body).toContain("Short Edition");
    expect(body).toMatch(/runs in a web page/);
    expect(body).toMatch(/no cloud service/);
    expect(body).toMatch(/no hardware/);
    expect(body).toMatch(/kit/);
    expect(body).toMatch(/dots/);
    expect(body).not.toMatch(/\b(first|only|original|pioneer|invented|never been done)\b/i);
  });
});

describe("Property 8: For judges is first and its links are true", () => {
  // Feature: finish-pages-readme, Property 8
  const judges = (): string => section("For judges");

  it("comes before the live markers, the pictures and How Kiro built this", () => {
    const text = readme();
    const at = text.indexOf("## For judges");
    expect(text.slice(0, at).match(/^## /gm)).toBeNull();
    for (const later of ["<!-- live-site-link:start -->", "<!-- video-link:start -->", "docs/images/morning-paper-printing.png", "## How Kiro built this"]) {
      expect(text.indexOf(later), later).toBeGreaterThan(at);
    }
  });

  it("links the site, both apps, the playground and the gallery at the address and paths of the deploy config", () => {
    const home = siteAddress()!;
    expect(home).toBe("https://tonybatty.github.io/tickertape/");
    const links = [...judges().matchAll(/\]\((https:[^)]+)\)/g)].map((m) => m[1]!);
    expect(links).toEqual([home, `${home}paper/`, `${home}stories/`, `${home}playground/`, `${home}gallery/`]);
    expect(appLink("paper")).toBe("/tickertape/paper/");
    expect(appLink("stories")).toBe("/tickertape/stories/");
  });

  it("puts the live site in the marked line, says no printer is needed, and gives three steps for each app", () => {
    expect(readme()).toContain("<!-- live-site-link:start -->\nLive site: https://tonybatty.github.io/tickertape/\n<!-- live-site-link:end -->");
    expect(normal(judges())).toMatch(/works with no printer/);
    for (const app of ["Morning Paper", "Story dispenser"]) {
      const at = judges().indexOf(`To see the ${app} print:`);
      expect(at, app).toBeGreaterThan(-1);
      const steps = judges().slice(at).split("\n\n")[1]!.split("\n").filter((l) => l.startsWith("- "));
      expect(steps, app).toHaveLength(3);
    }
  });

  it("links every repository file it names, and each exists", () => {
    for (const link of [...judges().matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]!).filter((l) => !l.startsWith("https:"))) {
      expect(existsSync(join(ROOT, link)), link).toBe(true);
    }
  });
});
