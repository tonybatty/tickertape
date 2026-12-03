import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { DESK_COLOUR, applyLook } from "../src/dom/frame.js";

// Feature: no-flash, properties 1 to 4. The inline look script of each page head, run against fakes.

const repo = (path: string): string => readFileSync(fileURLToPath(new URL(`../../../${path}`, import.meta.url)), "utf8");
const PAGES = [
  { name: "site", file: "site/index.html", key: undefined },
  { name: "stories", file: "apps/stories/index.html", key: "stories.settings" },
  { name: "paper", file: "apps/brief/index.html", key: "paper.haunt" },
] as const;

function lookScript(html: string, haunt: boolean): string {
  const head = html.slice(0, html.indexOf("</head>"));
  const match = /<script>([\s\S]*?)<\/script>/.exec(head);
  expect(match, "a script in the head").not.toBeNull();
  return match![1]!.split("%HAUNT_DEFAULT%").join(String(haunt));
}

interface Run {
  look: string | undefined;
  background: string | undefined;
  theme: string | undefined;
}

function run(code: string, storage: { getItem(key: string): string | null }): Run {
  const attrs: Record<string, string> = {};
  const style: { backgroundColor?: string } = {};
  const meta = { content: undefined as string | undefined, setAttribute: (n: string, v: string) => void (meta.content = n === "content" ? v : meta.content) };
  const document = {
    documentElement: { setAttribute: (n: string, v: string) => void (attrs[n] = v), style },
    querySelector: (selector: string) => (selector.includes("theme-color") ? meta : null),
  };
  new Function("document", "localStorage", code)(document, storage);
  return { look: attrs["data-look"], background: style.backgroundColor, theme: meta.content };
}

const store = (values: Record<string, string>): { getItem(key: string): string | null } => ({ getItem: (k) => values[k] ?? null });
const throwing = { getItem: (): string => { throw new Error("no storage"); } };
const expected = (look: "dark" | "light"): Run => ({ look, background: DESK_COLOUR[look], theme: DESK_COLOUR[look] });

describe("Property 1: the look is chosen from the saved setting", () => {
  test("the site is always light", () => {
    const code = lookScript(repo("site/index.html"), false);
    expect(run(code, store({}))).toEqual(expected("light"));
    expect(run(code, throwing)).toEqual(expected("light"));
  });

  test("the Story dispenser is dark unless a saved darkTales is false", () => {
    const code = lookScript(repo("apps/stories/index.html"), false);
    const saved = (value: unknown): Run => run(code, store({ "stories.settings": JSON.stringify(value) }));
    expect(saved({ darkTales: false })).toEqual(expected("light"));
    expect(saved({ darkTales: true })).toEqual(expected("dark"));
    expect(run(code, store({}))).toEqual(expected("dark"));
    expect(run(code, store({ "stories.settings": "{not json" }))).toEqual(expected("dark"));
    expect(saved({ darkTales: "no" })).toEqual(expected("dark"));
    expect(saved(null)).toEqual(expected("dark"));
    expect(run(code, throwing)).toEqual(expected("dark"));
  });

  test("the Morning Paper follows a saved haunt, else the build default", () => {
    for (const release of [true, false]) {
      const code = lookScript(repo("apps/brief/index.html"), release);
      const def = expected(release ? "dark" : "light");
      expect(run(code, store({ "paper.haunt": "true" }))).toEqual(expected("dark"));
      expect(run(code, store({ "paper.haunt": "false" }))).toEqual(expected("light"));
      expect(run(code, store({}))).toEqual(def);
      expect(run(code, store({ "paper.haunt": "yes" }))).toEqual(def);
      expect(run(code, store({ "paper.haunt": "\"true\"" }))).toEqual(def);
      expect(run(code, throwing)).toEqual(def);
    }
  });
});

describe("Property 2: the colours agree", () => {
  test("the two desk colours are the --tt-desk tokens of the two looks", () => {
    const css = repo("kit/web/src/newspaper.css");
    const token = (look: string): string => new RegExp(`\\[data-look="${look}"\\] \\{[^}]*?--tt-desk:\\s*(#[0-9a-f]{6})`).exec(css)![1]!;
    expect(token("light")).toBe(DESK_COLOUR.light);
    expect(token("dark")).toBe(DESK_COLOUR.dark);
    for (const page of PAGES) {
      const code = lookScript(repo(page.file), false);
      expect(code).toContain(`"${DESK_COLOUR.dark}"`);
      expect(code).toContain(`"${DESK_COLOUR.light}"`);
    }
  });
});

describe("Property 3: the head carries the pieces in order", () => {
  for (const page of PAGES) {
    test(`${page.name}: meta, look script, view-transition rules, font preload, then the rest, with the reduced-motion rule`, () => {
      const html = repo(page.file);
      const at = (text: string): number => {
        const i = html.indexOf(text);
        expect(i, text).toBeGreaterThan(-1);
        return i;
      };
      const meta = at('<meta name="theme-color"');
      const script = at("<script>");
      const style = at("@view-transition { navigation: auto; }");
      const preload = at('<link rel="preload"');
      expect(meta).toBeLessThan(script);
      expect(script).toBeLessThan(style);
      expect(style).toBeLessThan(preload);
      expect(preload).toBeLessThan(html.indexOf("</head>"));
      expect(html).toContain("::view-transition-old(root), ::view-transition-new(root) { animation-duration: 150ms; }");
      expect(html).toContain(".tt-header { view-transition-name: tt-header; }");
      expect(html).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ @view-transition \{ navigation: none; \} \}/);
      expect(html.indexOf('<link rel="manifest"') === -1 || html.indexOf('<link rel="manifest"') > preload).toBe(true);
    });
  }
});

describe("Property 4: the Morning Paper opens with its header and title", () => {
  const html = repo("apps/brief/index.html");
  test("index.html holds the header, the current link, the h1 and the intro", () => {
    expect(html).toContain('<header class="tt-header">');
    expect(html).toMatch(/<a class="tt-nav__link" href="%HOME_HREF%paper\/" aria-current="page">Morning Paper<\/a>/);
    expect(html).toContain('<h1 class="tt-name tt-name--title" data-page-title>The Morning Paper</h1>');
    expect(html).toContain("The Daily Haunt");
    expect(html).toContain("A small paper for your day, with the weather");
  });

  test("the app renders none of them", () => {
    const app = repo("apps/brief/src/ui/App.ts");
    expect(app).not.toMatch(/FrameHeader|tt-name--title|TEXT\.intro/);
  });
});

describe("applyLook keeps the colours the head script set in step", () => {
  test("a change of look moves data-look, the root colour and the theme-color meta together", () => {
    const attrs: Record<string, string> = {};
    const meta: Record<string, string> = {};
    const root = {
      setAttribute: (n: string, v: string) => void (attrs[n] = v),
      style: { backgroundColor: "" },
      ownerDocument: { querySelector: () => ({ setAttribute: (n: string, v: string) => void (meta[n] = v) }) },
    };
    applyLook(root, true);
    expect([attrs["data-look"], root.style.backgroundColor, meta["content"]]).toEqual(["dark", DESK_COLOUR.dark, DESK_COLOUR.dark]);
    applyLook(root, false);
    expect([attrs["data-look"], root.style.backgroundColor, meta["content"]]).toEqual(["light", DESK_COLOUR.light, DESK_COLOUR.light]);
  });
});
