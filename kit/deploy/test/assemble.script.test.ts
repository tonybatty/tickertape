import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { main } from "../scripts/assemble.js";
import { fakeApp, fakeSite } from "./fixtures.js";
import { capture, rootScript, tempDir, writeFiles } from "./scripts.helpers.js";

const COMMIT = "3f9a2c1" + "0".repeat(33);
const env = { TICKERTAPE_COMMIT: COMMIT, TICKERTAPE_COMMIT_DATE: "2026-12-03" };

/** Builds in the temp folder, with the stamped fixtures turned back into sources that hold the token. */
function setup(skip: Array<"site" | "stories" | "paper"> = []) {
  const dir = tempDir();
  const unstamp = (files: Record<string, string | Uint8Array>) =>
    Object.fromEntries(
      Object.entries(files).map(([p, c]) => [p, typeof c === "string" ? c.replace("Build 3f9a2c1, 3 December 2026", "%BUILD_VERSION%") : c]),
    );
  if (!skip.includes("site")) writeFiles(join(dir, "site"), unstamp(fakeSite()));
  if (!skip.includes("stories")) writeFiles(join(dir, "stories"), unstamp(fakeApp("stories")));
  if (!skip.includes("paper")) writeFiles(join(dir, "paper"), unstamp(fakeApp("paper")));
  const args = [join(dir, "site"), join(dir, "stories"), join(dir, "paper"), join(dir, "out", "pages")];
  return { dir, args, out: args[3]! };
}

describe("assemble script", () => {
  it("writes the Artifact, stamps the pages and writes build.json", async () => {
    const { args, out } = setup();
    const { code } = await capture(() => main(args, env));
    expect(code).toBe(0);
    for (const file of ["index.html", "404.html", "build.json", "stories/index.html", "paper/sw.js", "stories/assets/app.js"]) {
      expect(existsSync(join(out, file)), file).toBe(true);
    }
    expect(JSON.parse(readFileSync(join(out, "build.json"), "utf8"))).toEqual({
      commit: COMMIT,
      date: "2026-12-03",
      text: "Build 3f9a2c1, 3 December 2026",
    });
    expect(readFileSync(join(out, "index.html"), "utf8")).not.toContain("%BUILD_VERSION%");
  });

  it("a missing folder and an empty folder each get a placeholder and a notice, and the script succeeds", async () => {
    const { dir, args, out } = setup(["site", "paper"]);
    writeFiles(join(dir, "paper-empty"), {});
    const { mkdirSync } = await import("node:fs");
    mkdirSync(args[2]!, { recursive: true });
    const { code, out: printed } = await capture(() => main(args, env));
    expect(code).toBe(0);
    expect(readFileSync(join(out, "index.html"), "utf8")).toContain("data-placeholder");
    expect(readFileSync(join(out, "paper/index.html"), "utf8")).toContain("data-placeholder");
    expect(printed).toContain(args[0]!);
    expect(printed).toContain(args[2]!);
    expect(printed).toContain("placeholder");
  });

  it("a folder with files and no index.html fails, names the folder, and writes nothing", async () => {
    const { args, out } = setup();
    writeFiles(args[1]!, {});
    const { rmSync } = await import("node:fs");
    rmSync(join(args[1]!, "index.html"));
    const { code, out: printed } = await capture(() => main(args, env));
    expect(code).toBe(1);
    expect(printed).toContain(args[1]!);
    expect(existsSync(out)).toBe(false);
    expect(readdirSync(join(args[0]!, ".."))).not.toContain("out");
  });

  it("a bad commit fails and names the variable", async () => {
    const { args } = setup();
    const { code, out } = await capture(() => main(args, { TICKERTAPE_COMMIT: "abc" }));
    expect(code).toBe(1);
    expect(out).toContain("TICKERTAPE_COMMIT");
  });

  it("the root package.json has the deploy:assemble script", () => {
    expect(rootScript("deploy:assemble")).toBe("node --import ./kit/core/scripts/register.mjs kit/deploy/scripts/assemble.ts");
  });
});
