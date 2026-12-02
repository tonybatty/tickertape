// Writes `docs/write-up-facts.git.json`: the commits and counts that `docs/write-up-facts.md`
// takes from git history, so its tests pass in a shallow clone or a zip with no history.
// Run it in a full clone after changing a git fact in the facts file: `pnpm facts:snapshot`.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "../test/judge-pack/repo.js";
import { SNAPSHOT_PATH, computeSnapshot, historyKind, snapshotText } from "../test/judge-pack/history.js";

const kind = historyKind();
if (kind !== "full") {
  console.error(`facts:snapshot needs a full git clone; this copy has ${kind === "shallow" ? "a shallow history" : "no git history"}.`);
  process.exit(1);
}
writeFileSync(join(ROOT, SNAPSHOT_PATH), snapshotText(computeSnapshot()));
console.log(`Wrote ${SNAPSHOT_PATH}`);
