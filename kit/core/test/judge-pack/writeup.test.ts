import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET_CM } from "../../../../apps/brief/src/receipt/store.js";
import { SITE_TEXT } from "../../../../site/src/copy.js";
import { ROOT, facts, read, readme } from "./repo.js";

// Feature: writeup-readme. The write-up, the top of the README and the one sentence on the site.

const WHO_FOR = "Tickertape is for people who own a thermal receipt printer and want a small daily paper and a story to print from it.";
const EMPTY = "(Tony writes this)";
const PRAISE = ["excellent", "impressive", "powerful", "elegant", "seamless", "robust", "amazing", "great", "beautiful", "stunning", "innovative", "best", "wonderful", "polished", "delightful", "magical"];

const writeup = (): string => read("docs/kiro-writeup.md");

interface Section {
  title: string;
  body: string;
}

/** The `## ` sections of the write-up, in order. */
function sections(): Section[] {
  const parts = writeup().split(/^## /m).slice(1);
  return parts.map((part) => {
    const at = part.indexOf("\n");
    return { title: part.slice(0, at).trim(), body: part.slice(at + 1).trim() };
  });
}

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

  it("opens with the four lead parts, after the features, in order", () => {
    const titles = sections().map((s) => s.title);
    expect(titles.slice(0, 5)).toEqual(["What Tickertape does", ...LEAD]);
    expect(titles.indexOf("Kiro IDE, CLI, Web and Crew")).toBe(5);
  });
});

describe("Property 2: Every claim is linked and every link resolves", () => {
  // Feature: writeup-readme, Property 2: Every claim is linked and every link resolves
  const LINK = /\]\(([^)\s]+)\)/g;

  it("links every paragraph and list item outside an empty section to a file of the repository", () => {
    for (const { title, body } of sections()) {
      if (EMPTY_SECTIONS.includes(title)) continue;
      for (const claim of claims(body)) {
        const targets = [...claim.matchAll(LINK)].map((m) => m[1]!).filter((t) => !/^https?:/.test(t));
        expect(targets.length, `${title}: ${claim.slice(0, 80)}`).toBeGreaterThan(0);
      }
    }
  });

  it("resolves every relative link", () => {
    const text = writeup();
    const targets = [...text.matchAll(LINK)].map((m) => m[1]!);
    expect(targets.length).toBeGreaterThan(40);
    for (const target of targets) {
      expect(target, target).not.toMatch(/^https?:/);
      const path = target.split("#")[0]!;
      expect(existsSync(join(ROOT, dirname("docs/kiro-writeup.md"), path)), target).toBe(true);
    }
  });

  it("uses no outside source and none of the orchestrator's night plan", () => {
    expect(writeup()).not.toMatch(/https?:\/\//);
    expect(writeup()).not.toMatch(/night plan/i);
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

describe("Property 4: Empty sections stay empty", () => {
  // Feature: writeup-readme, Property 4: Empty sections stay empty
  it("holds only the marker in the bonus category, outside help and other tools", () => {
    for (const title of EMPTY_SECTIONS) expect(section(title).body, title).toBe(EMPTY);
  });
});

describe("Property 5: The write-up follows the style", () => {
  // Feature: writeup-readme, Property 5: The write-up follows the style
  it("holds no dash mark, exclamation mark, praise or home folder path", () => {
    const text = writeup();
    expect(text).not.toMatch(/[\u2013\u2014!]/);
    expect(text).not.toMatch(/\/Users\/|\/home\/|[A-Z]:\\Users/);
    const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
    for (const word of PRAISE) expect(words, word).not.toContain(word);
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
    expect(DEFAULT_BUDGET_CM).toBe(35);
  });
});

describe("Property 9: Counts stay true", () => {
  // Feature: writeup-readme, Property 9: Counts stay true
  it("names the write-up and this spec in the facts file", () => {
    expect(facts()).toContain("docs/kiro-writeup.md");
    expect(facts()).toContain(".kiro/specs/writeup-readme");
  });
});
