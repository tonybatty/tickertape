import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { COMPONENTS } from "../../src/components/index.js";
import { previewDocument } from "../../scripts/render-document.js";
import { SHELVES, SHELF_MINUTES, loadStories } from "../../../../story-library/src/index.js";
import { STORIES } from "../../../../story-library/src/data/index.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const read = (path: string): string => readFileSync(join(ROOT, path), "utf8");
const readme = (): string => read("README.md");

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const toNumber = (text: string): number => (/^\d+$/.test(text) ? Number(text) : (WORDS[text.toLowerCase()] ?? NaN));
const NUMBER = "(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)";

const rootPackage = JSON.parse(read("package.json")) as { engines: { node: string }; scripts: Record<string, string> };
const hookCount = readdirSync(join(ROOT, ".kiro", "hooks")).filter((name) => name.endsWith(".json")).length;
const appCount = readdirSync(join(ROOT, "apps")).filter((name) => statSync(join(ROOT, "apps", name)).isDirectory()).length;
const paperWidths = (() => {
  const result = previewDocument(read("docs/images/hello.json"));
  if (!result.ok) throw new Error(result.message);
  return result.pictures.map((picture) => Number(/receipt-(\d+)mm/.exec(picture.file)![1]));
})();

interface Claim {
  name: string;
  pattern: RegExp;
  /** The numbers the README may state with this pattern. */
  truth: number[];
}

const CLAIMS: Claim[] = [
  { name: "stories in the local build", pattern: new RegExp(`${NUMBER} first-choice stories`, "gi"), truth: [loadStories({ release: false }).length] },
  { name: "stories stored", pattern: new RegExp(`${NUMBER} stories are stored`, "gi"), truth: [STORIES.length] },
  { name: "shelves", pattern: new RegExp(`${NUMBER} shelves`, "gi"), truth: [SHELVES.length] },
  { name: "shelf lengths", pattern: new RegExp(`${NUMBER}[ -]minute`, "gi"), truth: SHELVES.map((shelf) => SHELF_MINUTES[shelf]) },
  { name: "kit pieces", pattern: new RegExp(`${NUMBER} pieces`, "gi"), truth: [COMPONENTS.length] },
  { name: "apps", pattern: new RegExp(`${NUMBER} apps`, "gi"), truth: [appCount] },
  { name: "Node version", pattern: /Node (\d+)/g, truth: [Number(/\d+/.exec(rootPackage.engines.node)![0])] },
  { name: "paper widths", pattern: /(\d+) mm/g, truth: paperWidths },
  { name: "agent hooks", pattern: new RegExp(`${NUMBER} agent hooks`, "gi"), truth: [hookCount] },
];

/** The README with code, links and image paths taken out. */
function prose(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`\n]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\]\([^)]*\)/g, "] ");
}

describe("Property 1: Every number is a checked claim", () => {
  // Feature: judge-pack, Property 1: Every number is a checked claim
  it("matches each claim with the repository", () => {
    const text = prose(readme());
    for (const claim of CLAIMS) {
      for (const match of text.matchAll(claim.pattern)) {
        expect(claim.truth, `${claim.name}: "${match[0]}"`).toContain(toNumber(match[1]!));
      }
    }
  });

  it("states the counts it must state", () => {
    const text = prose(readme());
    for (const claim of CLAIMS.filter((c) => ["stories in the local build", "stories stored", "shelves", "kit pieces", "apps"].includes(c.name))) {
      expect(text.match(claim.pattern), claim.name).not.toBeNull();
    }
  });

  it("leaves no digit that no claim covers", () => {
    let text = prose(readme());
    for (const claim of CLAIMS) text = text.replace(claim.pattern, " ");
    expect(text.match(/\d+/g)).toBeNull();
  });
});

const IMAGES = join(ROOT, "docs", "images");
const GOLDENS: Record<string, string> = {
  "story-58mm.png": "apps/stories/test/golden/story-58mm.png",
  "gallery-everyday-58mm.png": "kit/core/test/components/golden/gallery-everyday-58mm.png",
  "gallery-halloween-58mm.png": "kit/core/test/components/golden/gallery-halloween-58mm.png",
  "todo-58mm.png": "kit/core/test/components/golden/todo-58mm.png",
};

describe("Property 2: Pictures are real", () => {
  // Feature: judge-pack, Property 2: Pictures are real
  it("holds only PNG files and the one document", () => {
    const names = readdirSync(IMAGES).sort();
    expect(names.filter((name) => !name.endsWith(".png"))).toEqual(["hello.json"]);
    for (const name of names.filter((n) => n.endsWith(".png"))) {
      expect(readFileSync(join(IMAGES, name)).subarray(1, 4).toString("latin1"), name).toBe("PNG");
    }
  });

  it("makes each copy byte-equal to its golden", () => {
    for (const [name, golden] of Object.entries(GOLDENS)) {
      expect(readFileSync(join(IMAGES, name)).equals(readFileSync(join(ROOT, golden))), name).toBe(true);
    }
  });

  it("makes hello-58mm.png byte-equal to what receipt:preview gives now", () => {
    const result = previewDocument(read("docs/images/hello.json"));
    if (!result.ok) throw new Error(result.message);
    const picture = result.pictures.find((p) => p.file === "receipt-58mm.png")!;
    expect(readFileSync(join(IMAGES, "hello-58mm.png")).equals(Buffer.from(picture.png))).toBe(true);
  });

  it("names every picture in the README, and every named picture exists", () => {
    const named = [...readme().matchAll(/!\[[^\]]*\]\((docs\/images\/[^)]+)\)/g)].map((m) => m[1]!);
    const files = readdirSync(IMAGES).filter((n) => n.endsWith(".png")).map((n) => `docs/images/${n}`);
    expect(named.length).toBeGreaterThanOrEqual(4);
    for (const path of named) expect(existsSync(join(ROOT, path)), path).toBe(true);
    for (const path of files) expect(named, path).toContain(path);
  });

  it("gives every picture a caption line under it", () => {
    for (const match of readme().matchAll(/!\[([^\]]*)\]\(docs\/images\/[^)]+\)/g)) expect(match[1]!.length).toBeGreaterThan(10);
  });
});

/** The commands in the README's code blocks. */
function commands(): string[] {
  return [...readme().matchAll(/```[a-z]*\n([\s\S]*?)```/g)]
    .flatMap((m) => m[1]!.split("\n"))
    .map((line) => line.trim())
    .filter((line) => line.startsWith("pnpm "));
}

const PACKAGES: Record<string, string> = {
  "@tickertape/site": "site",
  "@tickertape/app-stories": "apps/stories",
  "@tickertape/app-brief": "apps/brief",
};

describe("Property 3: Every command is a real script", () => {
  // Feature: judge-pack, Property 3: Every command is a real script
  it("names a root script or a package script for each pnpm command", () => {
    const list = commands();
    expect(list.length).toBeGreaterThan(4);
    for (const command of list) {
      const words = command.split(/\s+/);
      if (words[1] === "install") continue;
      if (words[1] === "--filter") {
        const folder = PACKAGES[words[2]!];
        expect(folder, command).toBeDefined();
        const pkg = JSON.parse(read(`${folder}/package.json`)) as { scripts: Record<string, string> };
        expect(pkg.scripts[words[3]!], command).toBeDefined();
      } else {
        expect(rootPackage.scripts[words[1]!], command).toBeDefined();
      }
    }
  });

  it("gives the address of each app under its base", () => {
    const text = readme();
    expect(text).toContain("/tickertape/stories/");
    expect(text).toContain("/tickertape/paper/");
    for (const match of text.matchAll(/http:\/\/127\.0\.0\.1:\d+(\/\S*)?/g)) {
      expect(match[1] ?? "", match[0]).toMatch(/^\/tickertape\//);
    }
  });

  it("shows how to make a picture with receipt:preview", () => {
    expect(commands().some((c) => c.startsWith("pnpm receipt:preview docs/images/hello.json"))).toBe(true);
  });
});

describe("Property 4: No untrue claim", () => {
  // Feature: judge-pack, Property 4: No untrue claim
  const notBuilt = (): string => {
    const text = readme();
    const at = text.indexOf("## Not built yet");
    return at === -1 ? "" : text.slice(at);
  };
  const beforeNotBuilt = (): string => readme().replace(notBuilt(), "");

  it("gives no link to a live site and no link to a video", () => {
    const links = [...readme().matchAll(/https?:\/\/[^\s)>`]+/g)].map((m) => m[0]);
    for (const link of links) {
      expect(link, link).not.toMatch(/github\.io|youtu\.?be/);
    }
    expect(beforeNotBuilt()).not.toMatch(/video/i);
  });

  it("says there is no live link yet, and that the kit is not published", () => {
    expect(readme()).toMatch(/no live link yet/i);
    expect(readme()).toMatch(/not published|not a published package/i);
  });

  it("names the category and both app folders", () => {
    const text = readme();
    expect(text).toContain("Skeleton Crew");
    expect(text).toContain("apps/stories");
    expect(text).toContain("apps/brief");
  });

  it("says the release build holds no reviewed story yet", () => {
    expect(readme()).toMatch(/release build/i);
    expect(readme()).toMatch(/reviewed/i);
  });
});

describe("Property 5: Not built yet is honest", () => {
  // Feature: judge-pack, Property 5: Not built yet is honest
  const ITEMS = ["station", "weather", "real printer", "partial cut", "hooks", "Power", "mcp-server", "reviewed"];
  const section = (): string[] => {
    const text = readme();
    const at = text.indexOf("## Not built yet");
    expect(at).toBeGreaterThan(-1);
    const rest = text.slice(at + "## Not built yet".length);
    const end = rest.search(/\n## /);
    return (end === -1 ? rest : rest.slice(0, end)).split("\n").filter((line) => line.startsWith("- "));
  };

  it("has one line for each item", () => {
    const lines = section();
    for (const item of ITEMS) {
      expect(lines.filter((line) => line.includes(item)).length, item).toBe(1);
    }
  });

  it("keeps each line to one sentence", () => {
    for (const line of section()) expect(line.replace(/\.\)?$/, "").includes(". "), line).toBe(false);
  });
});

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

describe("Property 6: Research is clean", () => {
  // Feature: judge-pack, Property 6: Research is clean
  it("holds no path from a machine and no mention of the brief", () => {
    const files = walk(join(ROOT, "docs", "research"));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      expect(text, file).not.toContain("/Users/");
      expect(text, file).not.toMatch(/the brief/i);
    }
  });
});

const PRAISE = ["excellent", "impressive", "powerful", "elegant", "seamless", "robust", "amazing", "great", "beautiful", "stunning", "innovative", "best", "wonderful", "polished", "delightful", "magical"];

function facts(): string {
  return read("docs/write-up-facts.md");
}

describe("Property 7: Every fact has a source", () => {
  // Feature: judge-pack, Property 7: Every fact has a source
  const factLines = (): string[] =>
    facts()
      .split("\n")
      .filter((line) => line.startsWith("- "));

  it("ends every fact line with a source that exists", () => {
    const lines = factLines();
    expect(lines.length).toBeGreaterThan(40);
    for (const line of lines) {
      const match = /\[source: ([^\]]+)\]\s*$/.exec(line);
      expect(match, line).not.toBeNull();
      for (const token of match![1]!.split(", ").map((t) => t.trim())) {
        if (token === "night plan") continue;
        if (/^[0-9a-f]{7,40}$/.test(token)) {
          expect(() => execFileSync("git", ["cat-file", "-e", `${token}^{commit}`], { cwd: ROOT, stdio: "ignore" }), `${token} in ${line}`).not.toThrow();
        } else {
          expect(existsSync(join(ROOT, token)), `${token} in ${line}`).toBe(true);
        }
      }
    }
  });

  it("has the six parts in order", () => {
    const headings = [...facts().matchAll(/^## (.+)$/gm)].map((m) => m[1]!);
    expect(headings).toEqual([
      "What each stage's property tests caught",
      "What surprised us",
      "What was built unattended and what in chat",
      "The reviewer agent and the parallel workers",
      "Specs, steering, hooks, skills, the mcp-server and the Power",
      "Credits by stage",
    ]);
  });

  it("holds no word of praise", () => {
    const words = facts().toLowerCase().match(/[a-z]+/g) ?? [];
    for (const word of PRAISE) expect(words, word).not.toContain(word);
  });

  it("says 'not recorded' where a record has no finding, and mentions prove-apps", () => {
    expect(facts()).toMatch(/not recorded/i);
    expect(facts()).toContain("records/2026-12-02-prove-apps.md");
  });
});

describe("Property 8: Credits add up", () => {
  // Feature: judge-pack, Property 8: Credits add up
  it("sums the rows to the total, in runs and credits", () => {
    const text = facts();
    const part = text.slice(text.indexOf("## Credits by stage"));
    const rows = [...part.matchAll(/^\| ([^|]+) \| (\d+) \| ([\d.]+) \|$/gm)].map((m) => ({ name: m[1]!.trim(), runs: Number(m[2]), credits: Number(m[3]) }));
    const total = rows.find((row) => /^\*?\*?Total counted/.test(row.name));
    expect(total).toBeDefined();
    const stages = rows.filter((row) => row !== total);
    expect(stages.length).toBeGreaterThan(10);
    expect(stages.reduce((sum, row) => sum + row.runs, 0)).toBe(total!.runs);
    expect(Math.round(stages.reduce((sum, row) => sum + row.credits, 0) * 100) / 100).toBe(total!.credits);
    expect(part).toMatch(/not counted/i);
  });
});
