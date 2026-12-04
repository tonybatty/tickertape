import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COMPONENTS } from "../../src/components/index.js";
import { previewDocument } from "../../scripts/render-document.js";
import { SHELVES, SHELF_MINUTES, countWords, loadStories } from "../../../../story-library/src/index.js";
import { STORIES } from "../../../../story-library/src/data/index.js";
import { receiptParts } from "../../../../apps/stories/src/receipt/parts.js";
import { siteAddress } from "../../../deploy/src/index.js";
import { CURRENT_VERSION } from "../../src/version.js";
import { DEFAULT_BUDGET_CM } from "../../../../apps/brief/src/receipt/store.js";
import { ROOT, commitExists, facts, folders, git, names, read, readme, walk } from "./repo.js";
import { SNAPSHOT_PATH, computeSnapshot, historyKind, readSnapshot, snapshotText, statedFacts } from "./history.js";

// Full clone, shallow clone or no history (a zip). See history.ts.
const HISTORY = historyKind();

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const toNumber = (text: string): number => (/^\d+$/.test(text) ? Number(text) : (WORDS[text.toLowerCase()] ?? NaN));
const PLAN_HEADING = "Facts whose only source is the ignored night plan";
const NUMBER = "(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)";

const rootPackage = JSON.parse(read("package.json")) as { engines: { node: string }; scripts: Record<string, string> };
const hookCount = names(".kiro/hooks").filter((name) => name.endsWith(".json")).length;
const appCount = folders("apps").length;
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
  // Amended by finish-pages-readme, Requirement 4: the release build's reviewed stories, in total and on each shelf.
  { name: "reviewed stories in the release build", pattern: new RegExp(`${NUMBER} reviewed stories`, "gi"), truth: [loadStories({ release: true }).length] },
  { name: "reviewed stories on each shelf", pattern: new RegExp(`${NUMBER} on each shelf`, "gi"), truth: SHELVES.map((shelf) => loadStories({ release: true }).filter((story) => story.shelf === shelf).length) },
  { name: "shelves", pattern: new RegExp(`${NUMBER} shelves`, "gi"), truth: [SHELVES.length] },
  { name: "shelf lengths", pattern: new RegExp(`${NUMBER}[ -]minute`, "gi"), truth: SHELVES.map((shelf) => SHELF_MINUTES[shelf]) },
  { name: "kit pieces", pattern: new RegExp(`${NUMBER} pieces`, "gi"), truth: [COMPONENTS.length] },
  { name: "apps", pattern: new RegExp(`${NUMBER} apps`, "gi"), truth: [appCount] },
  { name: "Node version", pattern: /Node (\d+)/g, truth: [Number(/\d+/.exec(rootPackage.engines.node)![0])] },
  // Amended by docs-round7, Requirement 7: "5 mm head" and "20 mm tail" are margins, not paper widths.
  { name: "paper widths", pattern: /(\d+) mm(?! (?:head|tail))/g, truth: paperWidths },
  { name: "head and tail", pattern: /(\d+) mm (?:head|tail)/g, truth: [5, 20] }, // kit/web/src/profile.ts: 5 mm before the receipt, 20 mm before the cut
  { name: "default paper length", pattern: /(\d+) cm/g, truth: [DEFAULT_BUDGET_CM] },
  // shortcut: the years come from Tony's request and Wikimedia's Wikifeeds page, not from code. Check them against a record when one exists.
  { name: "years Wikimedia retires its featured feed", pattern: /(?:July|June) (\d{4})/g, truth: [2026, 2027] },
  { name: "agent hooks", pattern: new RegExp(`${NUMBER} agent hooks`, "gi"), truth: [hookCount] },
  // Amended by writeup-today, Requirement 4.4: the README repeats the counts of the facts file and the snapshot.
  { name: "commits", pattern: /(\d+) commits/g, truth: [readSnapshot().opening.total] },
  { name: "property tags", pattern: /(\d+) properties/g, truth: [readSnapshot().tags.count] },
  { name: "spec folders", pattern: /(\d+) spec folders/g, truth: [folders(".kiro/specs").length] },
  { name: "test files", pattern: /(\d+) test files/g, truth: [Number(/passed (\d+) test files/.exec(facts())![1])] },
  { name: "tests", pattern: /(\d+) tests/g, truth: [Number(/test files and (\d+) tests/.exec(facts())![1])] },
  { name: "days of the work", pattern: /(\d+) (?:November|December)/g, truth: [30, 3, 4] },
];

/** The README with code, links and image paths taken out. */
function prose(text: string): string {
  return text
    // video-link spec: the marked link places hold addresses, which may carry digits; they are checked by their own property.
    .replace(/<!-- (live-site-link|video-link):start -->[\s\S]*?<!-- \1:end -->/g, " ")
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
    for (const claim of CLAIMS.filter((c) => ["stories in the local build", "stories stored", "shelves", "kit pieces", "apps", "commits", "property tags", "spec folders", "test files", "tests", "days of the work"].includes(c.name))) {
      expect(text.match(claim.pattern), claim.name).not.toBeNull();
    }
  });

  it("leaves no digit that no claim covers", () => {
    let text = prose(readme());
    for (const claim of CLAIMS) text = text.replace(claim.pattern, " ");
    expect(text.match(/\d+/g)).toBeNull();
  });

  it("leaves no number word from one to ten that no claim covers", () => {
    let text = prose(readme());
    for (const claim of CLAIMS) text = text.replace(claim.pattern, " ");
    expect(text.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/gi)).toBeNull();
  });
});

const IMAGES = join(ROOT, "docs", "images");
const GOLDENS: Record<string, string> = {
  "gallery-everyday-58mm.png": "kit/core/test/components/golden/gallery-everyday-58mm.png",
  "gallery-halloween-58mm.png": "kit/core/test/components/golden/gallery-halloween-58mm.png",
  "todo-58mm.png": "kit/core/test/components/golden/todo-58mm.png",
};

describe("Property 2: Pictures are real", () => {
  // Feature: judge-pack, Property 2: Pictures are real
  it("holds only PNG files and the one document", () => {
    const listed = readdirSync(IMAGES).sort();
    expect(listed.filter((name) => !name.endsWith(".png"))).toEqual(["hello.json", "story.json"]);
    for (const name of listed.filter((n) => n.endsWith(".png"))) {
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

  it("makes story.json the receipt document the Story dispenser builds for a stored story", () => {
    const story = loadStories({ release: false }).find((s) => s.id === "aesop-the-dog-and-the-shadow");
    expect(story).toBeDefined();
    const built = { version: CURRENT_VERSION, parts: receiptParts({ ...story!, words: countWords(story!.text) }) };
    expect(JSON.parse(read("docs/images/story.json"))).toEqual(JSON.parse(JSON.stringify(built)));
  });

  it("makes story-58mm.png byte-equal to what receipt:preview gives for story.json", () => {
    const result = previewDocument(read("docs/images/story.json"));
    if (!result.ok) throw new Error(result.message);
    const picture = result.pictures.find((p) => p.file === "receipt-58mm.png")!;
    expect(readFileSync(join(IMAGES, "story-58mm.png")).equals(Buffer.from(picture.png))).toBe(true);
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

describe("Property 4: No untrue claim (amended by judge-pack-links)", () => {
  // Feature: judge-pack-links, Properties 1 to 3
  const notBuilt = (): string => {
    const text = readme();
    const at = text.indexOf("## Not built yet");
    return at === -1 ? "" : text.slice(at);
  };
  const marked = (name: string): string => {
    const start = `<!-- ${name}:start -->`;
    const end = `<!-- ${name}:end -->`;
    const text = readme();
    expect(text.split(start).length, start).toBe(2);
    expect(text.split(end).length, end).toBe(2);
    return text.slice(text.indexOf(start) + start.length, text.indexOf(end)).trim();
  };
  const withoutMarkers = (): string =>
    readme().replace(/<!-- (live-site-link|video-link):start -->[\s\S]*?<!-- \1:end -->/g, "");

  it("Property 1: each place exists once and is well formed", () => {
    expect(marked("live-site-link")).toMatch(/^Live site: (\(add link\)|https:\/\/\S+)$/);
    expect(marked("video-link")).toMatch(/^Video: (\(add link\)|https:\/\/\S+)$/);
  });

  it("Property 2: no link outside its place", () => {
    const outside = withoutMarkers();
    // Amended by finish-pages-readme, Requirement 5: the For judges list may link the pages of the site's own address.
    const home = siteAddress()!;
    for (const link of outside.matchAll(/https?:\/\/[^\s)>`]+/g)) {
      if (link[0].startsWith(home)) continue;
      expect(link[0], link[0]).not.toMatch(/github\.io|youtube\.com|youtu\.?be|vimeo\.com/);
    }
    expect(withoutMarkers().replace(notBuilt(), "")).not.toMatch(/video/i);
  });

  // Amended by judge-pack-publish-rules, Requirement 3: a live link changes the marked line only.
  it("Property 3: the README keeps saying the kit is not published as a package", () => {
    expect(readme()).toMatch(/not published|not a published package/i);
  });

  it("names the category and both app folders", () => {
    const text = readme();
    expect(text).toContain("Skeleton Crew");
    expect(text).toContain("apps/stories");
    expect(text).toContain("apps/brief");
  });

});

describe("Property 5: Not built yet is honest", () => {
  // Feature: judge-pack, Property 5: Not built yet is honest
  // Amended by judge-pack-publish-rules, Requirement 2: a line may leave once its item is done, so no test names an item.
  const section = (): string[] => {
    const text = readme();
    const at = text.indexOf("## Not built yet");
    expect(at).toBeGreaterThan(-1);
    const rest = text.slice(at + "## Not built yet".length);
    const end = rest.search(/\n## /);
    return (end === -1 ? rest : rest.slice(0, end)).split("\n").filter((line) => line.startsWith("- "));
  };

  it("keeps each line to one sentence", () => {
    for (const line of section()) expect(line.replace(/\.\)?$/, "").includes(". "), line).toBe(false);
  });
});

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

describe("Property 7: Every fact has a source", () => {
  // Feature: judge-pack, Property 7: Every fact has a source
  const factLines = (): string[] =>
    facts()
      .split("\n")
      .filter((line) => line.startsWith("- "));

  const NIGHT_PLAN_MARK = "[unchecked: from the orchestrator's night plan]";

  it("ends every fact line with a source that exists", () => {
    const lines = factLines();
    expect(lines.length).toBeGreaterThan(40);
    for (const line of lines) {
      const match = /\[source: ([^\]]+)\]( \[unchecked: from the orchestrator's night plan\])?\s*$/.exec(line);
      expect(match, line).not.toBeNull();
      for (const token of match![1]!.split(", ").map((t) => t.trim())) {
        if (token === "night plan") continue;
        if (/^[0-9a-f]{7,40}$/.test(token)) {
          // Every copy: the commit is recorded in the snapshot. A full clone also checks git itself.
          expect(readSnapshot().commits[token], `${token} in ${line}, recorded in ${SNAPSHOT_PATH}`).toMatch(/^[0-9a-f]{40}$/);
          if (HISTORY === "full") expect(commitExists(token), `${token} in ${line}`).toBe(true);
        } else {
          expect(existsSync(join(ROOT, token)), `${token} in ${line}`).toBe(true);
        }
      }
    }
  });

  it("marks every fact that cites only the night plan as unchecked, and no other", () => {
    for (const line of factLines()) {
      const match = /\[source: ([^\]]+)\]( \[unchecked: from the orchestrator's night plan\])?\s*$/.exec(line)!;
      const onlyPlan = match[1] === "night plan";
      expect(match[2] === undefined, line).toBe(!onlyPlan);
    }
    expect(facts()).toContain(NIGHT_PLAN_MARK);
  });

  it("checks the opening paragraph against the recorded git facts", () => {
    const stated = statedFacts();
    const snap = readSnapshot();
    expect(stated.opening).not.toBeNull();
    const opening = stated.opening!;
    expect(snap.opening.first.startsWith(opening.first)).toBe(true);
    expect(snap.opening.last).toBe(opening.last);
    expect(snap.opening.total).toBe(opening.total);
    for (const [day, count] of Object.entries(opening.perDay)) expect(snap.opening.perDay[day] ?? 0, day).toBe(count);
    expect(Object.values(snap.opening.perDay).reduce((x, y) => x + y, 0)).toBe(opening.total);
  });

  // On a full clone the recorded facts are worked out from git again, so they cannot drift from
  // history. This is what the git checks proved before the snapshot existed.
  it.runIf(HISTORY === "full")("the recorded git facts match git, in a full clone", () => {
    expect(snapshotText(computeSnapshot())).toBe(read(SNAPSHOT_PATH));
  });

  // Only a copy without full history may leave out the check above, and it must really lack it.
  it.runIf(HISTORY !== "full")("has no full history to check against, so the recorded git facts stand", () => {
    if (HISTORY === "none") expect(existsSync(join(ROOT, ".git"))).toBe(false);
    else expect(git("rev-parse", "--is-shallow-repository").trim()).toBe("true");
    expect(Object.keys(readSnapshot().commits).sort()).toEqual(statedFacts().cited);
  });

  it("checks the counts of properties, specs, steering, hooks and skills", () => {
    const text = facts();
    const tags = /The code holds (\d+) such tags across (\d+) specs\./.exec(text);
    expect(tags).not.toBeNull();
    // The tags were counted in git at the commit the opening paragraph names, before later stages
    // added their own. The count is recorded in the snapshot, which a full clone checks against git.
    const snap = readSnapshot();
    expect(snap.tags.at).toBe(/\[source: [0-9a-f]+, ([0-9a-f]+)\]/.exec(text)![1]);
    expect(snap.tags.count).toBe(Number(tags![1]));
    expect(snap.tags.specs).toBe(Number(tags![2]));
    expect(text).toContain(`${folders(".kiro/specs").length} folders in \`.kiro/specs/\``);
    expect(text).toContain(`${names(".kiro/steering").length} files in \`.kiro/steering/\``);
    expect(text).toContain(`${names(".kiro/hooks").filter((n) => n.endsWith(".json")).length} files in \`.kiro/hooks/\``);
    expect(text).toContain(`${names(".kiro/skills").length} in \`.kiro/skills/\``);
  });

  it("has the eight parts in order", () => {
    const headings = [...facts().matchAll(/^## (.+)$/gm)].map((m) => m[1]!);
    expect(headings).toEqual([
      "What each stage's property tests caught",
      "What surprised us",
      "What was built unattended and what in chat",
      "The reviewer agent and the parallel workers",
      "Specs, steering, hooks, skills, the mcp-server and the Power",
      "Run audit from Kiro Crew's saved run records",
      "Credits by stage",
      PLAN_HEADING,
    ]);
  });

  // Amended by writeup-today, Requirement 5: the facts whose only source is the ignored night plan stand under their own heading.
  it("holds each fact whose only source is the night plan under its own heading, and no other", () => {
    const text = facts();
    const at = text.indexOf(`## ${PLAN_HEADING}`);
    expect(at).toBeGreaterThan(-1);
    const [before, plan] = [text.slice(0, at), text.slice(at)];
    const onlyPlan = (line: string): boolean => line.startsWith("- ") && /\[source: night plan\]/.test(line);
    expect(before.split("\n").filter(onlyPlan)).toEqual([]);
    const planLines = plan.split("\n").filter((line) => line.startsWith("- "));
    expect(planLines.length).toBeGreaterThan(5);
    for (const line of planLines) expect(onlyPlan(line), line).toBe(true);
    expect(plan).toMatch(/not in git/i);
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
