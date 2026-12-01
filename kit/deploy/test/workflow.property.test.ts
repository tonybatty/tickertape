import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkWorkflowText, type WorkflowViolationKind } from "../src/workflow-check.js";

const good = readFileSync(new URL("./fixtures/publish.good.yml", import.meta.url), "utf8");

/** Replace exactly one piece of the good text. A break that does not change the text is a broken test. */
function swap(from: string | RegExp, to: string): string {
  const out = good.replace(from, to);
  if (out === good) throw new Error(`The break did not change the fixture: ${String(from)}`);
  return out;
}

const SUMMARY_STEP = /      - name: Show the build version\n.*\n/;

const breaks: Array<{ name: string; text: string; kinds: WorkflowViolationKind[] }> = [
  { name: "no needs on build", text: swap("    needs: check\n", ""), kinds: ["broken-chain"] },
  { name: "no needs on deploy", text: swap("    needs: build\n", ""), kinds: ["broken-chain"] },
  { name: "no test step", text: swap("      - run: pnpm test\n", ""), kinds: ["missing-step"] },
  { name: "no release step", text: swap("      - run: pnpm release:check\n", ""), kinds: ["missing-step"] },
  { name: "no stories step", text: swap("      - run: pnpm stories:check --release\n", ""), kinds: ["missing-step"] },
  { name: "no assemble step", text: swap("      - run: pnpm deploy:assemble\n", ""), kinds: ["missing-step"] },
  {
    name: "steps swapped",
    text: swap(
      "      - run: pnpm test\n      - run: pnpm release:check\n",
      "      - run: pnpm release:check\n      - run: pnpm test\n",
    ),
    kinds: ["step-order"],
  },
  {
    name: "continue-on-error",
    text: swap("      - run: pnpm test\n", "      - run: pnpm test\n        continue-on-error: true\n"),
    kinds: ["continue-on-error"],
  },
  {
    name: "if always",
    text: swap("      - run: pnpm deploy:check\n", "      - run: pnpm deploy:check\n        if: always()\n"),
    kinds: ["always-or-failure"],
  },
  {
    name: "if failure",
    text: swap("      - run: pnpm release:check\n", "      - run: pnpm release:check\n        if: failure()\n"),
    kinds: ["always-or-failure"],
  },
  {
    name: "build may write pages",
    text: swap("      contents: read\n    env:", "      contents: read\n      pages: write\n    env:"),
    kinds: ["wrong-permissions"],
  },
  { name: "deploy lacks id-token", text: swap("      id-token: write\n", ""), kinds: ["wrong-permissions"] },
  {
    name: "no repository guard",
    text: swap("    if: github.repository == 'tonybatty/tickertape'\n", ""),
    kinds: ["no-repo-guard"],
  },
  { name: "guarded ref changed", text: swap('"refs/heads/master" ]', '"refs/heads/main" ]'), kinds: ["no-ref-guard"] },
  {
    name: "deploy has another step",
    text: swap("        uses: actions/deploy-pages@v4\n", "        uses: actions/deploy-pages@v4\n      - uses: actions/download-artifact@v4\n"),
    kinds: ["deploys-other-artifact"],
  },
  {
    name: "second upload in build",
    text: swap("          path: out/pages\n", "          path: out/pages\n      - uses: actions/upload-pages-artifact@v3\n        with:\n          path: out/other\n"),
    kinds: ["deploys-other-artifact"],
  },
  { name: "no release flag", text: swap('    env:\n      TICKERTAPE_RELEASE: "1"\n', ""), kinds: ["no-release-flag"] },
  { name: "no version summary", text: swap(SUMMARY_STEP, ""), kinds: ["no-version-summary"] },
  {
    name: "no environment",
    text: swap("    environment:\n      name: github-pages\n      url: ${{ steps.deployment.outputs.page_url }}\n", ""),
    kinds: ["no-environment"],
  },
  { name: "no concurrency", text: swap("concurrency:\n  group: pages\n  cancel-in-progress: false\n\n", ""), kinds: ["no-concurrency"] },
];

const kindsOf = (text: string): string[] => [...new Set(checkWorkflowText(text).map((v) => v.kind))].sort();

describe("workflow text check", () => {
  it("the good fixture has no violation", () => {
    expect(checkWorkflowText(good)).toEqual([]);
  });

  // Feature: deploy-workflow, Property 1: Only a manual trigger
  it("Property 1: any extra trigger is named extra-trigger, and nothing else", () => {
    const trigger = fc.constantFrom("push", "pull_request", "schedule", "workflow_run", "release", "repository_dispatch");
    fc.assert(
      fc.property(fc.uniqueArray(trigger, { minLength: 1, maxLength: 3 }), (extras) => {
        const text = swap("  workflow_dispatch:\n", `  workflow_dispatch:\n${extras.map((t) => `  ${t}:\n`).join("")}`);
        expect(kindsOf(text)).toEqual(["extra-trigger"]);
        expect(checkWorkflowText(text).filter((v) => v.kind === "extra-trigger")).toHaveLength(extras.length);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: deploy-workflow, Property 1: Only a manual trigger
  it("Property 1: removing workflow_dispatch is named missing-dispatch", () => {
    expect(kindsOf(swap("  workflow_dispatch:\n", ""))).toEqual(["missing-dispatch"]);
  });

  // Feature: deploy-workflow, Property 1: Only a manual trigger
  it("Property 1: the inline forms of a trigger are read too", () => {
    expect(kindsOf(swap("on:\n  workflow_dispatch:\n", "on: [push]\n"))).toEqual(["extra-trigger", "missing-dispatch"]);
    expect(kindsOf(swap("on:\n  workflow_dispatch:\n", "on: push\n"))).toEqual(["extra-trigger", "missing-dispatch"]);
  });

  // Feature: deploy-workflow, Property 3: Nothing goes live if a check fails
  it("Property 3: each break gives exactly its violation, and the unbroken text gives none", () => {
    for (const b of breaks) expect(kindsOf(b.text), b.name).toEqual([...b.kinds].sort());
    fc.assert(
      fc.property(fc.constantFrom(...breaks), (b) => {
        expect(kindsOf(b.text)).toEqual([...b.kinds].sort());
      }),
      { numRuns: 100 },
    );
    expect(checkWorkflowText(good)).toEqual([]);
  });

  // Feature: deploy-workflow, Property 3: Nothing goes live if a check fails
  it("Property 3: comments and blank lines do not change the answer", () => {
    fc.assert(
      fc.property(fc.array(fc.nat({ max: 80 }), { maxLength: 10 }), (positions) => {
        const lines = good.split("\n");
        for (const p of positions) lines.splice(Math.min(p, lines.length), 0, "", "# a note");
        expect(checkWorkflowText(lines.join("\n"))).toEqual([]);
      }),
      { numRuns: 100 },
    );
  });
});
