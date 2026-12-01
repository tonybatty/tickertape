import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { scanForPagesEnable, scanForPublishStarts } from "../src/scans.js";
import { checkWorkflowText } from "../src/workflow-check.js";
import { ROOT } from "./tree.js";

// No skipIf and no existence guard: this fails until .github/workflows/publish.yml exists.
const text = readFileSync(join(ROOT, ".github/workflows/publish.yml"), "utf8");

describe("the real publish workflow", () => {
  it("has no violation", () => {
    expect(checkWorkflowText(text)).toEqual([]);
  });

  it("holds nothing that starts the workflow or turns Pages on", () => {
    expect(scanForPublishStarts({ "publish.yml": text })).toEqual([]);
    expect(scanForPagesEnable({ "publish.yml": text })).toEqual([]);
  });

  it("has workflow_dispatch as its only trigger", () => {
    const on = text.slice(text.indexOf("\non:"), text.indexOf("\nconcurrency:"));
    expect(on.match(/^ {2}\w+:/gm)).toEqual(["  workflow_dispatch:"]);
  });
});
