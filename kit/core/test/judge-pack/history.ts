import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, facts, git } from "./repo.js";

// The write-up facts cite commits and count things in git history. A judge may run the tests in a
// full clone, a clone with only the latest commit (GitHub's default checkout) or a downloaded zip
// with no `.git` at all. So the git facts are recorded once, from a full clone, in
// `docs/write-up-facts.git.json`. Every copy checks the facts against that file; a full clone also
// checks the file against git, so on a full copy the tests prove what they proved before.

export const SNAPSHOT_PATH = "docs/write-up-facts.git.json";

export interface FactsSnapshot {
  /** Every commit the facts file cites, short hash to full hash. */
  commits: Record<string, string>;
  /** The opening paragraph, counted at its last cited commit. */
  opening: { first: string; last: string; total: number; perDay: Record<string, number> }; // first is a full hash, last as the file states it
  /** The property tags, counted at the opening paragraph's last commit. */
  tags: { at: string; count: number; specs: number };
}

export type HistoryKind = "full" | "shallow" | "none";

/**
 * What git history this copy has: a full clone, a shallow clone, or none (a zip, with no `.git`).
 * Only a missing `.git` means "none". If `.git` is there and git fails, this throws, so a broken
 * clone can never quietly skip the full-clone check.
 */
export function historyKind(): HistoryKind {
  if (!existsSync(join(ROOT, ".git"))) return "none";
  return git("rev-parse", "--is-shallow-repository").trim() === "true" ? "shallow" : "full";
}

const OPENING =
  /The repository had (\d+) commits on master at its last commit when the counts were taken: (\d+) on 30 November, (\d+) on 1 December, (\d+) on 2 December, (\d+) on 3 December and (\d+) on 4 December\. \[source: ([0-9a-f]+), ([0-9a-f]+)\]/;

/** The numbers and hashes the facts file states. Reads the file only, never git. */
export function statedFacts(text: string = facts()) {
  const opening = OPENING.exec(text);
  const tags = /The code holds (\d+) such tags across (\d+) specs\./.exec(text);
  const cited = new Set<string>();
  for (const line of text.split("\n").filter((l) => l.startsWith("- ") || OPENING.test(l))) {
    const source = /\[source: ([^\]]+)\]/.exec(line);
    if (source === null) continue;
    for (const token of source[1]!.split(", ").map((t) => t.trim())) if (/^[0-9a-f]{7,40}$/.test(token)) cited.add(token);
  }
  return {
    opening:
      opening === null
        ? null
        : {
            total: Number(opening[1]),
            perDay: { "2026-11-30": Number(opening[2]), "2026-12-01": Number(opening[3]), "2026-12-02": Number(opening[4]), "2026-12-03": Number(opening[5]), "2026-12-04": Number(opening[6]) },
            first: opening[7]!,
            last: opening[8]!,
          },
    tags: tags === null ? null : { count: Number(tags[1]), specs: Number(tags[2]) },
    cited: [...cited].sort(),
  };
}

/** Works the snapshot out from git. Needs a full clone. */
export function computeSnapshot(): FactsSnapshot {
  const stated = statedFacts();
  if (stated.opening === null) throw new Error("The facts file has no opening paragraph.");
  const { first, last } = stated.opening;
  const commits: Record<string, string> = {};
  for (const hash of stated.cited) commits[hash] = git("rev-parse", "--verify", `${hash}^{commit}`).trim();
  const days = git("log", last, "--format=%ad", "--date=format:%Y-%m-%d").split("\n").filter((line) => line !== "");
  const perDay: Record<string, number> = {};
  for (const day of days) perDay[day] = (perDay[day] ?? 0) + 1;
  const found = git("grep", "-hoE", "Feature: [a-z0-9-]+, Property [0-9]+", last, "--", "*.ts")
    .split("\n")
    .map((line) => line.replace(/^[0-9a-f]+:/, ""))
    .filter((line) => line !== "");
  const unique = new Set(found);
  return {
    commits,
    opening: {
      first: git("log", "--reverse", "--format=%H", last).split("\n")[0]!,
      last,
      total: Number(git("rev-list", "--count", last).trim()),
      perDay,
    },
    tags: { at: last, count: unique.size, specs: new Set([...unique].map((line) => line.split(",")[0])).size },
  };
}

export function readSnapshot(): FactsSnapshot {
  return JSON.parse(readFileSync(join(ROOT, SNAPSHOT_PATH), "utf8")) as FactsSnapshot;
}

export function snapshotText(snapshot: FactsSnapshot): string {
  return `${JSON.stringify(snapshot, null, 2)}\n`;
}
