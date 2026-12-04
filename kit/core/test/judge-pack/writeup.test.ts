import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET_CM } from "../../../../apps/brief/src/receipt/store.js";
import { SITE_TEXT } from "../../../../site/src/copy.js";
import { ROOT, facts, folders, read, readme } from "./repo.js";
import { readSnapshot } from "./history.js";

// Feature: writeup-readme. The write-up, the top of the README and the one sentence on the site.

const WHO_FOR = "Tickertape is for people who own a thermal receipt printer and want a small daily paper and a story to print from it.";
const EMPTY = "(Tony writes this)";
const PRAISE = ["excellent", "impressive", "powerful", "elegant", "seamless", "robust", "amazing", "great", "beautiful", "stunning", "innovative", "best", "wonderful", "polished", "delightful", "magical"];

const writeup = (): string => read("docs/kiro-writeup.md");

interface Section {
  title: string;
  body: string;
}

/** The `## ` sections of a write-up text, in order. */
function sectionsOf(text: string): Section[] {
  const parts = text.split(/^## /m).slice(1);
  return parts.map((part) => {
    const at = part.indexOf("\n");
    return { title: part.slice(0, at).trim(), body: part.slice(at + 1).trim() };
  });
}

const sections = (): Section[] => sectionsOf(writeup());

const section = (title: string): Section => {
  const found = sections().find((s) => s.title === title);
  expect(found, title).toBeDefined();
  return found!;
};

/** The paragraphs and list items of a body, each as one string. Headings of a lower level are skipped. */
function claims(body: string): string[] {
  const items: string[] = [];
  for (const block of body.split(/\n\s*\n/)) {
    const lines = block.split("\n");
    if (lines.every((line) => line.startsWith("- ") || line.startsWith("  ") || /^\d+\. /.test(line))) {
      let current = "";
      for (const line of lines) {
        if (/^(- |\d+\. )/.test(line)) {
          if (current !== "") items.push(current);
          current = line;
        } else current += ` ${line.trim()}`;
      }
      if (current !== "") items.push(current);
    } else if (!block.startsWith("#") && !block.startsWith("|") && !block.startsWith("```")) {
      items.push(block);
    } else if (block.startsWith("|")) {
      items.push(block);
    }
  }
  return items;
}

const SUMMARY = "Summary for judges";
const ROUNDS = "Night 2 and the rounds of 3 December";
const LEAD = ["The unattended night", "The reviewer agent", "What surprised us", "The real bugs the property tests caught"];
const QUESTIONS = [
  "Kiro IDE, CLI, Web and Crew",
  "Custom agents",
  "Agent hooks",
  "Spec-driven development",
  "Steering docs",
  "MCP",
  "Property-based testing",
  "Kiro powers",
];
const EMPTY_SECTIONS = ["Bonus category", "Outside help", "Other tools"];

// Amended by judge-pack-publish-rules: the three sections Tony writes himself must exist and hold
// something. The placeholder or his own prose both pass, and the checks below skip them.
const LINK = /\]\(([^)\s]+)\)/g;

/** The names of Tony's sections that are missing or empty in a write-up text. */
function ownProblems(text: string): string[] {
  const found = sectionsOf(text);
  return EMPTY_SECTIONS.filter((title) => (found.find((s) => s.title === title)?.body.trim() ?? "") === "");
}

/** The write-up text with the body of each of Tony's sections replaced. */
function withOwn(text: string, body: string): string {
  return sectionsOf(text).reduce((acc, { title, body: old }) => (EMPTY_SECTIONS.includes(title) ? acc.replace(`## ${title}\n\n${old}`, () => `## ${title}\n\n${body}`) : acc), text);
}

/** The write-up text without Tony's sections. The link, outside-source and style checks read only this. */
// video-link spec: the write-up names the public video once, on its own line above "Summary for judges". That line is the one
// outside address the write-up may hold, so the link, outside-source and style checks skip it, as they skip Tony's sections.
const VIDEO_LINE = /^Video: \[[^\]]+\]\(https:\/\/(youtu\.be|www\.youtube\.com)\/[^)\s]+\)\.\n/m;

function withoutOwn(text: string): string {
  text = text.replace(VIDEO_LINE, "");
  return sectionsOf(text).reduce((acc, { title, body }) => (EMPTY_SECTIONS.includes(title) ? acc.replace(`## ${title}\n\n${body}`, () => `## ${title}\n`) : acc), text);
}

/** The paragraphs and list items outside Tony's sections that carry no relative link. */
function unlinked(text: string): string[] {
  const bad: string[] = [];
  for (const { title, body } of sectionsOf(text)) {
    if (EMPTY_SECTIONS.includes(title)) continue;
    for (const claim of claims(body)) {
      const targets = [...claim.matchAll(LINK)].map((m) => m[1]!).filter((t) => !/^https?:/.test(t));
      if (targets.length === 0) bad.push(`${title}: ${claim.slice(0, 80)}`);
    }
  }
  return bad;
}

/** Outside sources or the night plan outside Tony's sections. */
const outsideSource = (text: string): boolean => /https?:\/\//.test(withoutOwn(text)) || /night plan/i.test(withoutOwn(text));

/** Dash marks, exclamation marks, praise and home folder paths outside Tony's sections. */
function styleBreaks(text: string): string[] {
  const kept = withoutOwn(text);
  const bad: string[] = [];
  if (/[\u2013\u2014!]/.test(kept)) bad.push("dash or exclamation mark");
  if (/\/Users\/|\/home\/|[A-Z]:\\Users/.test(kept)) bad.push("home folder path");
  const words: string[] = kept.toLowerCase().match(/[a-z]+/g) ?? [];
  for (const word of PRAISE) if (words.includes(word)) bad.push(word);
  return bad;
}

describe("Property 1: Every question has its heading", () => {
  // Feature: writeup-readme, Property 1: Every question has its heading
  it("names each example question of the rules, and the rules still list them", () => {
    const rules = read(".kiro/steering/hackathon-rules.md");
    for (const word of ["Kiro IDE, CLI, Web, Crew", "Custom agents", "Agent hooks", "Spec-driven development", "Steering docs", "MCP", "Property-based testing", "Kiro powers"]) {
      expect(rules, word).toContain(word);
    }
    const titles = sections().map((s) => s.title);
    for (const title of [...LEAD, ...QUESTIONS, "Category", ...EMPTY_SECTIONS]) expect(titles, title).toContain(title);
  });

  // Amended by writeup-today: the summary and table come first, and a part on the later rounds follows the four lead parts.
  it("opens with the summary, the four lead parts and the rounds, in order", () => {
    const titles = sections().map((s) => s.title);
    expect(titles.slice(0, 6)).toEqual([SUMMARY, "What Tickertape does", ...LEAD]);
    expect(titles.indexOf(ROUNDS)).toBe(6);
    expect(titles.indexOf("Kiro IDE, CLI, Web and Crew")).toBe(7);
  });
});

describe("Property 2: Every claim is linked and every link resolves", () => {
  // Feature: writeup-readme, Property 2: Every claim is linked and every link resolves
  // Amended by judge-pack-publish-rules: Tony's three sections are skipped.

  it("links every paragraph and list item outside Tony's sections to a file of the repository", () => {
    expect(unlinked(writeup())).toEqual([]);
  });

  it("resolves every relative link", () => {
    const text = withoutOwn(writeup());
    const targets = [...text.matchAll(LINK)].map((m) => m[1]!);
    expect(targets.length).toBeGreaterThan(40);
    for (const target of targets) {
      expect(target, target).not.toMatch(/^https?:/);
      const path = target.split("#")[0]!;
      expect(existsSync(join(ROOT, dirname("docs/kiro-writeup.md"), path)), target).toBe(true);
    }
  });

  it("uses no outside source and none of the orchestrator's night plan, outside Tony's sections", () => {
    expect(outsideSource(writeup())).toBe(false);
  });
});

describe("Property 3: The run counts match the audit", () => {
  // Feature: writeup-readme, Property 3: The run counts match the audit
  const audit = read("records/2026-12-03-run-audit.md");
  const ledgerRuns = Number(/\| Total \| \| \| (\d+) \|/.exec(audit)![1]);
  const ledgerRows = Number(/\| Total \| \| \| \d+ \| (\d+) \|/.exec(audit)![1]);
  const recordRuns = Number(/(\d+) runs and [\d.]+ credits/.exec(facts())![1]);
  const part = (): string => section("The unattended night").body;

  it("reads its numbers from the records", () => {
    expect(ledgerRuns).toBe(112);
    expect(ledgerRows).toBe(118);
    expect(recordRuns).toBe(103);
  });

  it("says Kiro Crew, the three agents, the backend, the provider and the models", () => {
    const text = part();
    for (const word of ["Kiro Crew", "`kirocrew`", "`kirocrew-worker`", "`reviewer`", "`kas`", "`acp`", "`auto`", "`claude-opus-5.5`"]) expect(text, word).toContain(word);
    expect(text).toMatch(/not recorded/i);
  });

  it("gives the ledger count and the night record count, and says the ledger is right", () => {
    const text = part();
    expect(text).toContain(`${ledgerRuns} runs`);
    expect(text).toContain(`${ledgerRows} finishes`);
    expect(text).toContain(`${recordRuns} runs`);
    expect(text).toMatch(/the ledger is right/i);
    expect(text).toContain("records/2026-12-03-run-audit.md");
    expect(text).toContain("records/2026-12-02-night-build.md");
  });

  it("gives the runs of each agent as the audit does", () => {
    const text = part();
    for (const match of audit.matchAll(/^\| (kirocrew|reviewer|kirocrew-worker) \| kas \(provider acp\) \| ([\w.-]+) \| (\d+) \|/gm)) {
      expect(text, `${match[1]} ${match[2]}`).toMatch(new RegExp(`\`${match[1]}\`[^\\n|]*\`${match[2]!.replace(/\./g, "\\.")}\`[^\\n|]*\\b${match[3]}\\b`));
    }
  });
});

describe("Property 4: Tony's sections exist and are not empty", () => {
  // Feature: judge-pack-publish-rules, Property 1: Tony's sections exist and are not empty
  const SAMPLES = [
    "I used a free image tool for the cover. Nobody else helped with the code.",
    "We tried one other editor for a day. It did not suit this work!\n\nSee [their page](https://example.com) and the great docs \u2014 all outside sources.",
  ];

  it("holds something in the bonus category, outside help and other tools", () => {
    expect(ownProblems(writeup())).toEqual([]);
  });

  it("fails when one of the sections is missing or empty", () => {
    expect(ownProblems(withOwn(writeup(), ""))).toEqual(EMPTY_SECTIONS);
    expect(ownProblems(writeup().replace("## Other tools", "## Something else"))).toEqual(["Other tools"]);
  });

  it("passes every check with the placeholder", () => {
    const text = withOwn(writeup(), EMPTY);
    expect(ownProblems(text)).toEqual([]);
    expect(unlinked(text)).toEqual([]);
    expect(outsideSource(text)).toBe(false);
    expect(styleBreaks(text)).toEqual([]);
  });

  it("passes every check with sample prose: no links, first person, a plain sentence, outside links and style breaks", () => {
    for (const sample of SAMPLES) {
      const text = withOwn(writeup(), sample);
      expect(text, sample).toContain(sample);
      expect(ownProblems(text), sample).toEqual([]);
      expect(unlinked(text), sample).toEqual([]);
      expect(outsideSource(text), sample).toBe(false);
      expect(styleBreaks(text), sample).toEqual([]);
    }
  });

  it("still checks every other section", () => {
    const text = writeup().replace("## What Tickertape does\n", "## What Tickertape does\n\nA claim with no link, see https://example.com, it is great!\n");
    expect(unlinked(text).length).toBeGreaterThan(0);
    expect(outsideSource(text)).toBe(true);
    expect(styleBreaks(text)).toContain("dash or exclamation mark");
    expect(styleBreaks(text)).toContain("great");
  });
});

describe("Property 5: The write-up follows the style", () => {
  // Feature: writeup-readme, Property 5: The write-up follows the style
  // Amended by judge-pack-publish-rules: Tony's three sections are skipped.
  it("holds no dash mark, exclamation mark, praise or home folder path outside Tony's sections", () => {
    expect(styleBreaks(writeup())).toEqual([]);
  });
});

describe("Property 6: The README opens with how Kiro built this", () => {
  // Feature: writeup-readme, Property 6: The README opens with how Kiro built this
  it("puts the section before What is in it, opens with the sentence and links the write-up", () => {
    const text = readme();
    const at = text.indexOf("## How Kiro built this");
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeLessThan(text.indexOf("## What is in it"));
    const body = text.slice(at).split(/\n## /)[0]!;
    expect(body.split("\n").slice(1).join("\n").trim().startsWith(WHO_FOR)).toBe(true);
    expect(body).toContain("(docs/kiro-writeup.md)");
  });

  it("keeps Not built yet as the last section before the licence", () => {
    const headings = [...readme().matchAll(/^## (.+)$/gm)].map((m) => m[1]!);
    expect(headings.slice(-2)).toEqual(["Not built yet", "Licence"]);
  });
});

describe("Property 7: The site says who it is for", () => {
  // Feature: writeup-readme, Property 7: The site says who it is for
  it("ends the first-screen sentence with the same sentence", () => {
    // The sentence sits in its own first-screen slot under the lead headline (newspaper-pages spec).
    const html = read("site/index.html");
    const slot = /data-slot="who-for"[^>]*>([^<]*)</.exec(html);
    expect(slot).not.toBeNull();
    expect(slot![1]!.trim()).toBe(WHO_FOR);
  });
});

describe("Property 8: The README data paragraph is true", () => {
  // Feature: writeup-readme, Property 8: The README data paragraph is true
  const text = (): string => readme().replace(/\s+/g, " ");

  it("says where the news and weather come from, and what the entry is", () => {
    expect(text()).toMatch(/news comes from Wikimedia's featured feed/);
    expect(text()).toMatch(/retiring (that feed|it) gradually between July 2026 and June 2027/);
    expect(text()).toMatch(/weather comes from Open-Meteo's free service/);
    expect(text()).toMatch(/non-commercial use/);
    expect(text()).toMatch(/personal, non-commercial entry/);
  });

  it("says the paper still prints when either is missing, and what it does", () => {
    expect(text()).toMatch(/still prints if either is missing/);
    expect(text()).toMatch(/copy saved earlier the same day/);
    expect(text()).toMatch(/leaves that part out/);
    // The code behind the sentence. The build with no data is tested in apps/brief/test/receipt/missing-data.unit.test.ts.
    expect(read("apps/brief/src/receipt/data.ts")).toMatch(/saved\["date"\] !== date/);
  });

  it("gives the default paper length the code has", () => {
    expect(text()).toContain(`${DEFAULT_BUDGET_CM} cm`);
    expect(DEFAULT_BUDGET_CM).toBe(45);
  });
});

describe("Property 9: Counts stay true", () => {
  // Feature: writeup-readme, Property 9: Counts stay true
  it("names the write-up and this spec in the facts file", () => {
    expect(facts()).toContain("docs/kiro-writeup.md");
    expect(facts()).toContain(".kiro/specs/writeup-readme");
  });
});

describe("Property 10: The table, the tools and the rounds", () => {
  // Feature: writeup-today, Property 1: The table is complete and honest
  const FEATURES = ["Specs", "Steering", "Hooks", "Reviewer agent", "Skills", "MCP server", "Power", "Kiro Crew"];
  const rows = (): string[][] =>
    section(SUMMARY)
      .body.split("\n")
      .filter((line) => line.startsWith("| ") && !/^\| (-+|Feature) /.test(line))
      .map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()));

  it("has one row for each Kiro feature, with what it did, a file and a status", () => {
    expect(rows().map((row) => row[0])).toEqual(FEATURES);
    for (const row of rows()) {
      expect(row, row[0]).toHaveLength(4);
      expect(row[1]!.length, row[0]).toBeGreaterThan(10);
      expect(row[2], row[0]).toMatch(LINK);
      expect(row[3], row[0]).toMatch(/^(ran live|built, not yet run)$/);
    }
  });

  it("says 'ran live' only for a feature whose row links a record that shows a run", () => {
    for (const row of rows()) {
      if (row[3] !== "ran live") continue;
      const targets = [...row[2]!.matchAll(LINK)].map((m) => m[1]!);
      expect(targets.some((t) => /\.\.\/records\/2026-12-0[23]-[a-z0-9-]+\.md/.test(t)), row[0]).toBe(true);
    }
  });

  it("does not claim a live run for the hooks, the MCP server, the Power or the skills", () => {
    const status = Object.fromEntries(rows().map((row) => [row[0], row[3]]));
    for (const name of ["Hooks", "MCP server", "Power", "Skills"]) expect(status[name], name).toBe("built, not yet run");
  });

  // Feature: writeup-today, Property 2: Each tool has its record
  it("says the Kiro IDE did the early planning as Tony states, and links the files that show it", () => {
    const body = section("Kiro IDE, CLI, Web and Crew").body;
    expect(body).toMatch(/Tony states/);
    expect(body).toMatch(/Kiro IDE[^\n]*early planning/);
    expect(body).toContain("](../.kiro/steering/");
    expect(body).toContain("](../.kiro/specs/receipt-document/");
  });

  it("links a record for the first night, night 2, round 3, the polish round and the finish-up round", () => {
    const text = section("Kiro IDE, CLI, Web and Crew").body + section(ROUNDS).body;
    for (const record of ["2026-12-02-night-build", "2026-12-03-night-build-2", "2026-12-03-round-3", "2026-12-03-polish", "2026-12-03-finish-up"]) {
      expect(text, record).toContain(`](../records/${record}.md`);
    }
    expect(section(ROUNDS).body).toMatch(/night 2/i);
    expect(section(ROUNDS).body).toMatch(/round 3/i);
    expect(section(ROUNDS).body).toMatch(/polish/i);
    expect(section(ROUNDS).body).toMatch(/finish-up/i);
  });

  // Feature: writeup-today, Property 3: The write-up states and does not hedge
  it("opens without hedging about what the repository does not say", () => {
    const opening = writeup().split(/^## /m)[0]!;
    expect(opening).not.toMatch(/not recorded|leaves the part out|does not say/i);
  });

  // Feature: writeup-today, Property 4: The counts match
  it("states the commits, spec folders and property tags of the snapshot and the tree", () => {
    const snap = readSnapshot();
    const body = section(SUMMARY).body;
    expect(body).toContain(`${snap.opening.total} commits`);
    expect(body).toContain(`${folders(".kiro/specs").length} spec folders`);
    expect(body).toContain(`${snap.tags.count} properties`);
    expect(section("Property-based testing").body).toContain(`${snap.tags.count} \`// Feature: <spec>, Property <n>\` tags across ${snap.tags.specs} specs`);
  });

  it("keeps Tony's three sections as the placeholder or his own text, in order, at the end", () => {
    expect(sections().slice(-3).map((s) => s.title)).toEqual(EMPTY_SECTIONS);
  });
});

describe("video-link spec: the video line", () => {
  it("names the public video once, above Summary for judges", () => {
    const text = writeup();
    const lines = text.split("\n").filter((l) => VIDEO_LINE.test(`${l}\n`));
    expect(lines).toHaveLength(1);
    expect(text.indexOf(lines[0]!)).toBeLessThan(text.indexOf("## Summary for judges"));
  });
});
