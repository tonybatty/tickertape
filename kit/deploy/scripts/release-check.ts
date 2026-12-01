import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { formatReleaseCheck, releaseCheckPassed, runReleaseCheck, type ReleaseCheckDeps } from "../src/release-check.js";

/** The real reader and the real git runner. `git` gets an argument array and never a shell string. */
export function realDeps(): ReleaseCheckDeps {
  return {
    readFile(path) {
      try {
        return readFileSync(path, "utf8");
      } catch {
        return null;
      }
    },
    exists: (path) => existsSync(path),
    git(args) {
      try {
        const stdout = execFileSync("git", args, { encoding: "utf8", maxBuffer: 2 * 1024 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
        return { code: 0, stdout };
      } catch (error) {
        const status = (error as { status?: unknown }).status;
        return { code: typeof status === "number" ? status : 1, stdout: "" };
      }
    },
  };
}

/** Print one line per item, and each warning after its line. Returns 1 if an item failed. */
export function main(_args: string[], _env: Record<string, string | undefined>, deps: ReleaseCheckDeps = realDeps()): number {
  const results = runReleaseCheck(deps);
  console.log(formatReleaseCheck(results));
  if (releaseCheckPassed(results)) return 0;
  console.error("The release check failed. Fix the items marked FAIL and run it again.");
  return 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2), process.env));
}
