import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { REPO_STEPS, REPO_URL } from "../src/copy";
import { allText } from "./helpers/text-rules";

// Feature: site, Property 8: The page claims only what is true
// Validates: Requirements 7.1, 7.2, 7.3, 7.5, 7.6
const root = fileURLToPath(new URL("../../", import.meta.url));
const json = (path: string): Record<string, any> => JSON.parse(readFileSync(join(root, path), "utf8"));

function workspacePackages(): Map<string, Record<string, any>> {
  const found = new Map<string, Record<string, any>>();
  const dirs = ["site", "story-library", ...["kit", "apps"].flatMap((group) => readdirSync(join(root, group)).map((name) => `${group}/${name}`))];
  for (const dir of dirs) {
    if (!existsSync(join(root, dir, "package.json"))) continue;
    const pkg = json(`${dir}/package.json`);
    found.set(String(pkg["name"]), pkg);
  }
  return found;
}

describe("Property 8: the page claims only what is true", () => {
  const rootScripts = Object.keys(json("package.json")["scripts"]);
  const packages = workspacePackages();

  test("no install line for a package that is not published", () => {
    for (const { label, text } of allText()) {
      // Word boundaries, because "pnpm install" holds the letters "npm install".
      for (const bad of [/\bpnpm add\b/, /\bnpm (install|i)\b/, /\byarn add\b/, /\bnpx\b/]) expect({ label, has: bad.test(text) }).toEqual({ label, has: false });
    }
  });

  test("every pnpm command names a real script", () => {
    for (const step of REPO_STEPS.filter((s) => s.kind === "command" && s.text.startsWith("pnpm"))) {
      const filter = /^pnpm --filter (\S+) (\S+)/.exec(step.text);
      if (filter !== null) {
        const pkg = packages.get(filter[1]!);
        expect(pkg, step.text).toBeDefined();
        expect(Object.keys(pkg?.["scripts"] ?? {}), step.text).toContain(filter[2]);
        continue;
      }
      const word = /^pnpm (\S+)/.exec(step.text)![1]!;
      expect(["install", "test", ...rootScripts], step.text).toContain(word);
    }
  });

  test("every @tickertape name is a package of the workspace", () => {
    for (const { label, text } of allText()) {
      for (const name of text.match(/@tickertape\/[a-z0-9-]+/g) ?? []) expect({ label, known: packages.has(name) }).toEqual({ label, known: true });
    }
  });

  test("the git clone address is the repository", () => {
    const clones = REPO_STEPS.filter((s) => s.text.startsWith("git clone"));
    expect(clones).toHaveLength(1);
    expect(clones[0]!.text).toBe(`git clone ${REPO_URL}`);
  });

  test("no printer model is named unless a record says it printed and worked", () => {
    // Files only: records/ also holds folders of pictures (records/design-pass/).
    const records = readdirSync(join(root, "records"), { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => readFileSync(join(root, "records", entry.name), "utf8"));
    for (const model of ["MUNBYN", "ITPP047", "Epson", "TM-T20", "TM-m30"]) {
      const proven = records.some((record) => record.includes(model) && /\bprinted\b/.test(record) && /\bworked\b/.test(record));
      if (proven) continue;
      for (const { label, text } of allText()) expect({ label, has: text.toLowerCase().includes(model.toLowerCase()) }).toEqual({ label, has: false });
    }
  });
});
