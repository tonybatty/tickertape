import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { appLink, formatVersion, siteBase } from "../../kit/deploy/src/index";
import { BROWSER_LINE, REPO_STEPS, SITE_TEXT, paperLineFor } from "../src/copy";
import { REPO_ROOT, buildSite, type BuiltSite } from "./helpers/build-site";
import { classifyLink, decodeEntities, readAnchors, readCodeBlock, readLinks } from "./helpers/page-facts";

const SITE_ROOT = fileURLToPath(new URL("../", import.meta.url));
const HELLO_FILE = join(SITE_ROOT, "src/hello-document.ts");
const COMMIT = "0123456789abcdef0123456789abcdef01234567";
const ENV = { TICKERTAPE_COMMIT: COMMIT, TICKERTAPE_COMMIT_DATE: "2026-12-02" };
const SLOW = 120_000;

let built: BuiltSite;
let html: string;
const scratch: string[] = [];

/** A folder inside `site/`, so a document in it can import `@tickertape/core` as the real one does. */
async function scratchDir(): Promise<string> {
  const dir = await mkdtemp(join(SITE_ROOT, ".scratch-"));
  scratch.push(dir);
  return dir;
}

beforeAll(async () => {
  built = await buildSite({ withApps: true, env: ENV });
  html = built.files.get("index.html")!.toString("utf8");
}, SLOW);

afterAll(async () => {
  await built?.remove();
  await Promise.all(scratch.map((dir) => rm(dir, { recursive: true, force: true })));
}, 30_000);

describe("Property 10: every link goes somewhere", () => {
  test("every Link is a file, an app or a repository path", () => {
    const ctx = {
      base: siteBase(),
      files: new Set(built.files.keys()),
      apps: built.apps,
      appAddresses: { stories: appLink("stories"), paper: appLink("paper") },
      repoRoot: REPO_ROOT,
      html,
    };
    const defects = readLinks(html).flatMap((value) => {
      const result = classifyLink(value, ctx);
      return "defect" in result ? [`${value}: ${result.defect}`] : [];
    });
    expect(defects).toEqual([]);
  });

  test("it links to both apps, whose builds hold an index.html, and to no video", () => {
    const links = readLinks(html);
    expect(links).toContain(appLink("stories"));
    expect(links).toContain(appLink("paper"));
    expect(built.apps.stories.has("index.html")).toBe(true);
    expect(built.apps.paper.has("index.html")).toBe(true);
    for (const anchor of readAnchors(html)) expect(`${anchor.href} ${anchor.text}`).not.toMatch(/youtube|youtu\.be|video/i);
  });

  test("the cards come in the order stories, paper", () => {
    expect(html.indexOf(appLink("stories"))).toBeLessThan(html.indexOf(appLink("paper")));
  });

  test("every address the page loads starts with the site base", () => {
    for (const tag of html.match(/<(?:link|script)\b[^>]*>/g) ?? []) {
      for (const value of readLinks(tag)) expect(value.startsWith(siteBase()), tag).toBe(true);
    }
  });

  test("every link to another site says noopener and opens in the same tab", () => {
    for (const anchor of readAnchors(html).filter((a) => a.href.startsWith("https://"))) {
      expect(anchor.rel).toContain("noopener");
      expect(anchor.target).not.toBe("_blank");
    }
  });

  test("there is no 404.html", () => {
    expect(built.files.has("404.html")).toBe(false);
  });
});

describe("the page's claims and structure", () => {
  test("one h1, the lede, the browser line and the sentence are in the bytes", () => {
    expect(html.match(/<h1 class="np-plate tt-name tt-name--hero">Tickertape<\/h1>/g)).toHaveLength(1);
    expect(html).toContain(`<p class="lede np-headline">${SITE_TEXT.sentence}</p>`);
    expect(decodeEntities(/<p class="browser-line">([\s\S]*?)<\/p>/.exec(html)![1]!)).toBe(BROWSER_LINE);
    expect(/<title>Tickertape[^<]*<\/title>/.test(html)).toBe(true);
  });

  test("Property 2: the code shown is the file, in a figure with a caption and a focusable pre", () => {
    const file = readFileSync(HELLO_FILE, "utf8");
    expect(readCodeBlock(html)).toBe(file.replace(/\n$/, ""));
    const figure = /<figure\b[^>]*>([\s\S]*?)<\/figure>/.exec(html)![1]!;
    expect(figure).toContain('<pre tabindex="0">');
    expect(decodeEntities(/<figcaption>([\s\S]*?)<\/figcaption>/.exec(figure)![1]!)).toBe(SITE_TEXT.helloCaption);
  });

  test("each command step is the whole text of one code element, in order, in the steps list", () => {
    const list = /<ol>([\s\S]*?)<\/ol>/.exec(html)![1]!;
    const codes = [...list.matchAll(/<code(?: tabindex="0")?>([\s\S]*?)<\/code>/g)].map((m) => decodeEntities(m[1]!));
    expect(codes).toEqual(REPO_STEPS.filter((s) => s.kind === "command").map((s) => s.text));
  });

  test("Property 8 (built half): it names no install line and no published package", () => {
    const text = decodeEntities(html.replace(/<[^>]*>/g, " "));
    for (const bad of [/\bpnpm add\b/, /\bnpm (install|i)\b/, /\byarn add\b/, /\bnpx\b/, /\bpublished\b/i]) expect(text).not.toMatch(bad);
    const scripts = Object.keys(JSON.parse(readFileSync(join(REPO_ROOT, "package.json"), "utf8")).scripts);
    for (const step of REPO_STEPS.filter((s) => s.kind === "command" && s.text.startsWith("pnpm"))) {
      expect(["install", "test", ...scripts]).toContain(step.text.split(" ")[1]);
    }
  });

  test("Property 19: the Morning Paper line is built from the app's Sections", () => {
    const sections = readFileSync(join(REPO_ROOT, "apps/brief/src/receipt/sections.ts"), "utf8");
    const ids = [...(/SECTION_ORDER[^=]*=\s*\[([^\]]*)\]/.exec(sections)![1]!).matchAll(/"(\w+)"/g)].map((m) => m[1]!);
    const line = paperLineFor(ids);
    expect(line.ok).toBe(true);
    if (line.ok) expect(html).toContain(`<p>${line.text}</p>`);
  });

  test("Property 16 (built half): no token, one version element, no worker, no manifest", () => {
    expect(html).not.toMatch(/%[A-Z][A-Z0-9_]*%/);
    expect(html.match(/data-build-version/g)).toHaveLength(1);
    expect(html).toContain(`>${formatVersion({ commit: COMMIT, date: "2026-12-02" })}<`);
    for (const path of built.files.keys()) expect(path).not.toMatch(/(^|\/)sw\.js$|manifest/);
  });

  test("Requirement 4.4: the built script names the site and keeps only the shared printer setting in storage", () => {
    const script = [...built.files].filter(([path]) => path.endsWith(".js")).map(([, bytes]) => bytes.toString("utf8")).join("\n");
    expect(script).toContain("tickertape-site");
    // Since morning fix 1e the site reads and writes the one printer setting every page shares, and nothing else.
    expect(script).toContain("tickertape:printer:1");
    for (const call of ["sessionStorage", "indexedDB"]) expect(script).not.toContain(call);
  });
});

describe("builds that change one input", () => {
  test("Requirement 14.2: two builds of one source are byte-equal, apart from nothing", { timeout: SLOW }, async () => {
    const again = await buildSite({ env: ENV });
    try {
      expect([...again.files.keys()].sort()).toEqual([...built.files.keys()].sort());
      for (const [path, bytes] of built.files) expect(again.files.get(path)!.equals(bytes), path).toBe(true);
    } finally {
      await again.remove();
    }
  });

  test("Property 2: a changed character shows in the code block", { timeout: SLOW }, async () => {
    const dir = await scratchDir();
    const changed = join(dir, "hello-document.ts");
    await writeFile(changed, readFileSync(HELLO_FILE, "utf8").replace("Hello from the kit", "Hello from the kit."));
    const other = await buildSite({ env: ENV, helloDocumentPath: changed });
    try {
      const code = readCodeBlock(other.files.get("index.html")!.toString("utf8"));
      expect(code).toContain("Hello from the kit.");
    } finally {
      await other.remove();
    }
  });

  test("an empty hello document stops the build and names the file", { timeout: SLOW }, async () => {
    const dir = await scratchDir();
    const empty = join(dir, "hello-document.ts");
    await writeFile(empty, "");
    await expect(buildSite({ env: ENV, helloDocumentPath: empty })).rejects.toThrow(empty);
  });

  test("Property 19: a Section list with no sudoku gives a card line without it", { timeout: SLOW }, async () => {
    const dir = await scratchDir();
    await mkdir(dir, { recursive: true });
    const file = join(dir, "sections.ts");
    await writeFile(file, 'export const SECTION_ORDER = ["masthead", "weather", "news"];\n');
    const other = await buildSite({ env: ENV, briefSectionsPath: file });
    try {
      const page = other.files.get("index.html")!.toString("utf8");
      expect(page).toContain("with the weather and gentle news.");
      expect(page).not.toContain("sudoku");
    } finally {
      await other.remove();
    }
  });

  test("a missing sections file stops the build and names it", { timeout: SLOW }, async () => {
    const missing = join(SITE_ROOT, "nowhere", "sections.ts");
    expect(existsSync(missing)).toBe(false);
    await expect(buildSite({ env: ENV, briefSectionsPath: missing })).rejects.toThrow(missing);
  });
});
