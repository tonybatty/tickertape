export type WorkflowViolationKind =
  | "extra-trigger"
  | "missing-dispatch"
  | "no-ref-guard"
  | "no-repo-guard"
  | "broken-chain"
  | "missing-step"
  | "step-order"
  | "continue-on-error"
  | "always-or-failure"
  | "wrong-permissions"
  | "no-environment"
  | "no-concurrency"
  | "deploys-other-artifact"
  | "no-release-flag"
  | "no-version-summary";

export interface WorkflowViolation {
  kind: WorkflowViolationKind;
  detail: string;
}

interface Line {
  indent: number;
  text: string;
}

const REPO_GUARD = "github.repository == 'tonybatty/tickertape'";
const GUARDED_REF = "refs/heads/master";

/** Lines with their indent. Blank lines and whole-line comments are dropped. */
function parse(text: string): Line[] {
  const out: Line[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const trimmed = raw.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    out.push({ indent: raw.length - raw.trimStart().length, text: trimmed });
  }
  return out;
}

/** The lines after `lines[index]` that are indented deeper than it. */
function block(lines: Line[], index: number): Line[] {
  const head = lines[index]!;
  const out: Line[] = [];
  for (let i = index + 1; i < lines.length; i += 1) {
    if (lines[i]!.indent <= head.indent) break;
    out.push(lines[i]!);
  }
  return out;
}

function findKey(lines: Line[], indent: number, key: string): number {
  return lines.findIndex((l) => l.indent === indent && (l.text === `${key}:` || l.text.startsWith(`${key}: `)));
}

/** Split a block into groups, each starting at a line of the block's smallest indent. */
function groups(lines: Line[]): Line[][] {
  if (lines.length === 0) return [];
  const indent = Math.min(...lines.map((l) => l.indent));
  const out: Line[][] = [];
  for (const line of lines) {
    if (out.length === 0 || (line.indent === indent && line.text.startsWith("- "))) out.push([]);
    out[out.length - 1]!.push(line);
  }
  return out;
}

interface Job {
  name: string;
  lines: Line[];
  steps: string[];
}

function readJobs(lines: Line[]): Map<string, Job> {
  const jobs = new Map<string, Job>();
  const at = findKey(lines, 0, "jobs");
  if (at < 0) return jobs;
  const body = block(lines, at);
  const jobIndent = body.length ? Math.min(...body.map((l) => l.indent)) : 2;
  for (let i = 0; i < body.length; i += 1) {
    const head = body[i]!;
    if (head.indent !== jobIndent || !head.text.endsWith(":")) continue;
    const jobLines = block(body, i);
    const stepsAt = jobLines.findIndex((l) => l.text === "steps:");
    const stepLines = stepsAt >= 0 ? block(jobLines, stepsAt) : [];
    const steps = groups(stepLines).map((g) => g.map((l) => l.text).join("\n"));
    jobs.set(head.text.slice(0, -1), { name: head.text.slice(0, -1), lines: jobLines, steps });
  }
  return jobs;
}

function mapOf(job: Job, key: string): Record<string, string> {
  const at = job.lines.findIndex((l) => l.text === `${key}:`);
  const out: Record<string, string> = {};
  if (at < 0) return out;
  for (const line of block(job.lines, at)) {
    const m = /^([\w-]+):\s*(.*)$/.exec(line.text);
    if (m) out[m[1]!] = m[2]!.replace(/^"(.*)"$/, "$1");
  }
  return out;
}

function sameMap(a: Record<string, string>, b: Record<string, string>): boolean {
  const ka = Object.keys(a).sort();
  const kb = Object.keys(b).sort();
  return ka.length === kb.length && ka.every((k, i) => k === kb[i] && a[k] === b[k]);
}

function stepIndex(job: Job, test: (step: string) => boolean): number {
  return job.steps.findIndex(test);
}

const runIs = (command: string) => (step: string) =>
  step.split("\n").some((l) => l === `- run: ${command}` || l === `run: ${command}`);

/**
 * Check the text of the publish workflow. No YAML library: it reads keys by their indent, which is enough
 * for the one file this checks, and it keeps the package free of new dependencies.
 */
export function checkWorkflowText(text: string): WorkflowViolation[] {
  const out: WorkflowViolation[] = [];
  const add = (kind: WorkflowViolationKind, detail: string) => out.push({ kind, detail });
  const lines = parse(text);

  // Triggers.
  const onAt = findKey(lines, 0, "on");
  if (onAt < 0) {
    add("missing-dispatch", "The workflow has no on: block.");
  } else {
    const inline = lines[onAt]!.text.slice(3).trim();
    const triggers = inline
      ? inline.replace(/[[\]]/g, "").split(",").map((t) => t.trim()).filter(Boolean)
      : block(lines, onAt)
          .filter((l) => l.indent === Math.min(...block(lines, onAt).map((b) => b.indent)))
          .map((l) => l.text.replace(/:.*$/, ""));
    if (!triggers.includes("workflow_dispatch")) add("missing-dispatch", "workflow_dispatch is not a trigger.");
    for (const t of triggers) {
      if (t !== "workflow_dispatch") add("extra-trigger", `The trigger "${t}" would start the workflow without Tony.`);
    }
  }

  // Concurrency.
  const concAt = findKey(lines, 0, "concurrency");
  const conc = concAt < 0 ? [] : block(lines, concAt).map((l) => l.text);
  if (!conc.includes("group: pages") || !conc.includes("cancel-in-progress: false")) {
    add("no-concurrency", "The workflow needs concurrency group pages with cancel-in-progress false.");
  }

  // Lines that make a run unsafe, anywhere in the file.
  for (const line of lines) {
    if (/^(-\s+)?continue-on-error/.test(line.text)) add("continue-on-error", "continue-on-error lets a failed check pass.");
    if (/^(-\s+)?if:/.test(line.text) && /\b(always|failure|cancelled)\(\)/.test(line.text)) {
      add("always-or-failure", "An if with always(), failure() or cancelled() can run a step after a failure.");
    }
  }

  const jobs = readJobs(lines);
  const check = jobs.get("check");
  const build = jobs.get("build");
  const deploy = jobs.get("deploy");
  for (const [name, job] of [["check", check], ["build", build], ["deploy", deploy]] as const) {
    if (!job) {
      add("broken-chain", `The ${name} job is missing.`);
      continue;
    }
    const guard = job.lines.find((l) => l.indent === Math.min(...job.lines.map((x) => x.indent)) && l.text.startsWith("if:"));
    if (!guard || guard.text !== `if: ${REPO_GUARD}`) add("no-repo-guard", `The ${name} job has no repository guard.`);
  }

  if (check) {
    const first = check.steps[0] ?? "";
    if (!first.includes(`"$GITHUB_REF" != "${GUARDED_REF}"`) || !first.includes("exit 1")) {
      add("no-ref-guard", "The first step of check must refuse any ref but refs/heads/master.");
    }
    const needs = [
      ["pnpm install --frozen-lockfile", runIs("pnpm install --frozen-lockfile")],
      ["pnpm test", runIs("pnpm test")],
      ["pnpm release:check", runIs("pnpm release:check")],
      ["pnpm stories:check --release", runIs("pnpm stories:check --release")],
    ] as const;
    const at = needs.map(([, test]) => stepIndex(check, test));
    needs.forEach(([label], i) => {
      if (at[i]! < 0) add("missing-step", `The check job has no step "${label}".`);
    });
    if (at.every((n) => n >= 0) && !at.every((n, i) => i === 0 || n > at[i - 1]!)) {
      add("step-order", "The check job must install, then test, then release:check, then stories:check.");
    }
    if (!sameMap(mapOf(check, "permissions"), { contents: "read" })) {
      add("wrong-permissions", "The check job may only have contents: read.");
    }
  }

  if (build) {
    if (!(build.lines.some((l) => l.text === "needs: check"))) add("broken-chain", "The build job must need check.");
    if (!sameMap(mapOf(build, "permissions"), { contents: "read" })) {
      add("wrong-permissions", "The build job may only have contents: read.");
    }
    if (mapOf(build, "env")["TICKERTAPE_RELEASE"] !== "1") {
      add("no-release-flag", 'The build job must set TICKERTAPE_RELEASE: "1".');
    }
    if (!build.lines.some((l) => l.text.includes("$GITHUB_STEP_SUMMARY"))) {
      add("no-version-summary", "The build job must write the build version to $GITHUB_STEP_SUMMARY.");
    }
    const assemble = stepIndex(build, runIs("pnpm deploy:assemble"));
    const verify = stepIndex(build, runIs("pnpm deploy:check"));
    const uploads = build.steps.filter((s) => s.includes("actions/upload-pages-artifact"));
    const upload = stepIndex(build, (s) => s.includes("actions/upload-pages-artifact"));
    if (assemble < 0) add("missing-step", "The build job has no step pnpm deploy:assemble.");
    if (verify < 0) add("missing-step", "The build job has no step pnpm deploy:check.");
    if (upload < 0) add("missing-step", "The build job has no upload-pages-artifact step.");
    if (assemble >= 0 && verify >= 0 && upload >= 0 && !(assemble < verify && verify < upload)) {
      add("step-order", "The build job must assemble, then check, then upload.");
    }
    if (uploads.length > 1 || uploads.some((s) => !s.split("\n").includes("path: out/pages"))) {
      add("deploys-other-artifact", "The build job must upload one artifact, from out/pages.");
    }
  }

  if (deploy) {
    if (!deploy.lines.some((l) => l.text === "needs: build")) add("broken-chain", "The deploy job must need build.");
    if (!sameMap(mapOf(deploy, "permissions"), { pages: "write", "id-token": "write" })) {
      add("wrong-permissions", "The deploy job needs pages: write and id-token: write, and nothing else.");
    }
    if (mapOf(deploy, "environment")["name"] !== "github-pages") {
      add("no-environment", "The deploy job must use the github-pages environment.");
    }
    const onlyDeploy =
      deploy.steps.length === 1 &&
      deploy.steps[0]!.includes("uses: actions/deploy-pages@v4") &&
      !deploy.steps[0]!.includes("run:") &&
      !deploy.steps[0]!.includes("with:");
    if (!onlyDeploy) add("deploys-other-artifact", "The deploy job must have one step, actions/deploy-pages, and nothing else.");
  }

  return out;
}
