import { SECRET_ALLOW, SECRET_PATTERNS, type SecretAllowEntry, type SecretPattern } from "./secret-patterns.js";

export interface ReleaseCheckDeps {
  /** The text of a file, or null if there is none. */
  readFile(path: string): string | null;
  exists(path: string): boolean;
  git(args: string[]): { code: number; stdout: string };
}

export interface ReleaseCheckResult {
  item: number;
  name: string;
  status: "pass" | "fail" | "manual";
  evidence: string;
  warnings: string[];
}

/** The seven items, in the order of `.kiro/steering/release-check.md`. */
export const RELEASE_ITEMS = [
  "It builds from a fresh clone",
  "The licence is detected",
  "The .kiro folder is tracked and not ignored",
  "No secrets appear anywhere in the history",
  "Both app links work with no login",
  "The video link is public",
  "Every number the README states matches the repository",
] as const;

export const HISTORY_WARNING_BYTES = 50 * 1024 * 1024;

function item1(deps: ReleaseCheckDeps): { status: "pass" | "fail"; evidence: string } {
  const problems: string[] = [];
  if (!deps.exists("pnpm-lock.yaml")) problems.push("pnpm-lock.yaml is missing");
  const raw = deps.readFile("package.json");
  let pkg: Record<string, unknown> = {};
  try {
    pkg = raw === null ? {} : (JSON.parse(raw) as Record<string, unknown>);
  } catch {
    problems.push("package.json is not valid JSON");
  }
  if (typeof pkg["packageManager"] !== "string") problems.push("package.json has no packageManager");
  if (typeof pkg["engines"] !== "object" || pkg["engines"] === null) problems.push("package.json has no engines");
  return problems.length
    ? { status: "fail", evidence: problems.join("; ") }
    : { status: "pass", evidence: "pnpm-lock.yaml, packageManager and engines are present" };
}

function item2(deps: ReleaseCheckDeps): { status: "pass" | "fail"; evidence: string } {
  const text = deps.readFile("LICENSE");
  if (text === null) return { status: "fail", evidence: "LICENSE is missing" };
  if (!text.trimStart().startsWith("MIT License")) return { status: "fail", evidence: "LICENSE does not open with MIT License" };
  return { status: "pass", evidence: "LICENSE opens with MIT License" };
}

function item3(deps: ReleaseCheckDeps): { status: "pass" | "fail"; evidence: string } {
  const tracked = deps.git(["ls-files", ".kiro"]);
  if (tracked.code !== 0 || tracked.stdout.trim() === "") return { status: "fail", evidence: "git tracks no file under .kiro" };
  const ignored = deps.git(["check-ignore", ".kiro"]);
  if (ignored.code === 0 && ignored.stdout.trim() !== "") return { status: "fail", evidence: ".kiro is ignored by git" };
  return { status: "pass", evidence: "git tracks files under .kiro and does not ignore it" };
}

/** Scan the text of `git log --all -p`. Returns where each secret is, never the secret itself. */
export function scanHistory(
  history: string,
  patterns: readonly SecretPattern[] = SECRET_PATTERNS,
  allow: readonly SecretAllowEntry[] = SECRET_ALLOW,
): Array<{ commit: string; file: string; kind: string }> {
  const found: Array<{ commit: string; file: string; kind: string }> = [];
  const seen = new Set<string>();
  let commit = "unknown";
  let file = "unknown";
  for (const line of history.split("\n")) {
    const c = /^commit ([0-9a-f]{7,40})\b/.exec(line);
    if (c) {
      commit = c[1]!.slice(0, 7);
      file = "unknown";
      continue;
    }
    const f = /^\+\+\+ b\/(.+)$/.exec(line) ?? /^--- a\/(.+)$/.exec(line) ?? /^diff --git a\/.+ b\/(.+)$/.exec(line);
    if (f) {
      file = f[1]!;
      continue;
    }
    if (line.startsWith("+++") || line.startsWith("---")) continue;
    for (const { name, pattern } of patterns) {
      if (!pattern.test(line)) continue;
      if (allow.some((a) => commit.startsWith(a.commit.slice(0, 7)) && a.file === file)) continue;
      const key = `${commit}\u0000${file}\u0000${name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      found.push({ commit, file, kind: name });
    }
  }
  return found;
}

function item4(deps: ReleaseCheckDeps): { status: "pass" | "fail"; evidence: string; warnings: string[] } {
  const log = deps.git(["log", "--all", "-p"]);
  if (log.code !== 0) return { status: "fail", evidence: "git log --all -p failed, so the history was not scanned", warnings: [] };
  const warnings: string[] = [];
  const bytes = Buffer.byteLength(log.stdout, "utf8");
  if (bytes > HISTORY_WARNING_BYTES) {
    warnings.push(`History is ${Math.round(bytes / (1024 * 1024))} MB. The scan reads all of it and may be slow.`);
  }
  const hits = scanHistory(log.stdout);
  if (hits.length > 0) {
    const where = hits.map((h) => `${h.kind} in commit ${h.commit}, file ${h.file}`).join("; ");
    return { status: "fail", evidence: where, warnings };
  }
  return { status: "pass", evidence: "no secret pattern found in the whole history", warnings };
}

/** Run the release check. Items 5 to 7 need a live site, a video and a README, so they are manual. */
export function runReleaseCheck(deps: ReleaseCheckDeps): ReleaseCheckResult[] {
  const results: ReleaseCheckResult[] = [];
  const one = item1(deps);
  results.push({ item: 1, name: RELEASE_ITEMS[0], ...one, warnings: [] });
  const two = item2(deps);
  results.push({ item: 2, name: RELEASE_ITEMS[1], ...two, warnings: [] });
  const three = item3(deps);
  results.push({ item: 3, name: RELEASE_ITEMS[2], ...three, warnings: [] });
  const four = item4(deps);
  results.push({ item: 4, name: RELEASE_ITEMS[3], ...four });
  results.push({ item: 5, name: RELEASE_ITEMS[4], status: "manual", evidence: "Needs the live site. Tony checks it after the first publish.", warnings: [] });
  results.push({ item: 6, name: RELEASE_ITEMS[5], status: "manual", evidence: "Needs the video. Tony checks that the link opens when signed out.", warnings: [] });
  results.push({ item: 7, name: RELEASE_ITEMS[6], status: "manual", evidence: "Needs the README. Tony checks each number by hand.", warnings: [] });
  return results;
}

/** True when no item failed. A manual item never fails the check. */
export function releaseCheckPassed(results: ReleaseCheckResult[]): boolean {
  return results.every((r) => r.status !== "fail");
}

/** One line for each item, in order, and each warning on its own line under its item. */
export function formatReleaseCheck(results: ReleaseCheckResult[]): string {
  const out: string[] = [];
  for (const r of results) {
    out.push(`${r.item}. ${r.name}: ${r.status.toUpperCase()}. ${r.evidence}`);
    for (const w of r.warnings) out.push(`   Warning: ${w}`);
  }
  return out.join("\n");
}
