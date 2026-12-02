import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { HOOKS_DIR, ROOT, backticked, exists, read, rootScripts } from "./helpers.js";

// The trigger names in https://kiro.dev/docs/ide/whats-new-v1/hooks/ and https://kiro.dev/docs/hooks/types/.
const TRIGGERS = [
  "SessionStart",
  "Stop",
  "UserPromptSubmit",
  "PreTaskExec",
  "PostTaskExec",
  "PreToolUse",
  "PostToolUse",
  "PostFileCreate",
  "PostFileSave",
  "PostFileDelete",
];

const NEW_FILES = ["review-finished-spec.json", "test-kit-on-save.json"];
const SCRIPT = join(HOOKS_DIR, "test-kit-package.mjs");

interface Hook {
  name?: string;
  trigger?: string;
  matcher?: string;
  timeout?: number;
  action?: { type?: string; command?: string; prompt?: string };
}
interface HookFile {
  version?: string;
  hooks?: Hook[];
}

const load = (file: string): HookFile => JSON.parse(read(join(HOOKS_DIR, file))) as HookFile;

type Script = {
  packageOf: (path: string) => string | null;
  commandFor: (path: string) => string[] | null;
};
const loadScript = async (): Promise<Script> => (await import(pathToFileURL(SCRIPT).href)) as Script;

describe("Property 8: Hook files parse and name real things", () => {
  // Feature: kiro-skills-hooks, Property 8: Hook files parse and name real things
  it("has the two new files next to the existing one", () => {
    const files = readdirSync(HOOKS_DIR);
    for (const file of [...NEW_FILES, "test-after-task.json", "test-kit-package.mjs"]) expect(files).toContain(file);
  });

  for (const file of NEW_FILES) {
    it(`${file}: parses, is v1, and every hook is well formed`, () => {
      const parsed = load(file);
      expect(parsed.version).toBe("v1");
      expect(Array.isArray(parsed.hooks)).toBe(true);
      expect(parsed.hooks!.length).toBe(1);
      for (const hook of parsed.hooks!) {
        expect(typeof hook.name === "string" && hook.name.length > 0).toBe(true);
        expect(TRIGGERS).toContain(hook.trigger);
        if (hook.matcher !== undefined) expect(() => new RegExp(hook.matcher!)).not.toThrow();
        expect(["command", "agent"]).toContain(hook.action?.type);
        if (hook.action?.type === "command") expect(hook.action.command?.length ?? 0).toBeGreaterThan(0);
        if (hook.action?.type === "agent") expect(hook.action.prompt?.length ?? 0).toBeGreaterThan(0);
      }
    });

    it(`${file}: every script file, agent file and pnpm script it names exists`, () => {
      const scripts = Object.keys(rootScripts());
      for (const hook of load(file).hooks!) {
        const text = hook.action?.command ?? hook.action?.prompt ?? "";
        for (const match of text.matchAll(/(?:^|[\s"'`(])(\.kiro\/[A-Za-z0-9_./-]+)/g)) {
          expect(exists(match[1]!), `${match[1]} is missing`).toBe(true);
        }
        for (const match of text.matchAll(/\bpnpm ([a-z][a-z:-]*)/g)) {
          const word = match[1]!;
          // `pnpm exec` and `pnpm run` are pnpm's own commands, not scripts.
          if (word === "exec" || word === "run") continue;
          expect(scripts, `pnpm ${word} is not a script`).toContain(word);
        }
        for (const token of backticked(text)) {
          if (token.startsWith(".kiro/") || token.startsWith("kit/")) expect(exists(token), `${token} is missing`).toBe(true);
        }
      }
    });
  }

  it("leaves test-after-task.json as it was on master", () => {
    const hash = createHash("sha256").update(read(join(HOOKS_DIR, "test-after-task.json"))).digest("hex");
    expect(hash).toBe("e971d94fce85496142da76e619ef2b29880ebf63c3e2b0003d0f663242e1f5bd");
  });
});

describe("Property 11: The review hook is conditional and names the reviewer", () => {
  // Feature: kiro-skills-hooks, Property 11: The review hook is conditional and names the reviewer
  const hook = load("review-finished-spec.json").hooks![0]!;
  const prompt = hook.action?.prompt ?? "";

  it("fires after a spec task, with an agent action", () => {
    expect(hook.trigger).toBe("PostTaskExec");
    expect(hook.action?.type).toBe("agent");
  });

  it("reads tasks.md, does nothing while a task is unticked, and then runs the reviewer on the checked out branch", () => {
    for (const phrase of ["tasks.md", ".kiro/agents/reviewer.md", "reviewer", "branch", "do nothing"]) expect(prompt).toContain(phrase);
    expect(prompt.indexOf("do nothing")).toBeLessThan(prompt.indexOf("reviewer"));
  });
});

describe("Property 12: The review prompt counts indented sub-tasks", () => {
  const prompt = load("review-finished-spec.json").hooks![0]!.action?.prompt ?? "";

  it("says that lines starting with `- [ ]` after leading spaces count", () => {
    expect(prompt).toContain("start with `- [ ]` after any leading spaces");
    expect(prompt).toContain("sub-tasks");
  });

  it("describes a pattern that counts a sub-task and ignores ticked or prose lines", () => {
    const unticked = (text: string) => text.split("\n").filter((line) => /^ *- \[ \]/.test(line)).length;
    expect(unticked("- [ ] 1 a\n  - [ ] 1.1 b\n    - [ ] 1.2 c\n- [x] 2\n  - [x] 2.1\nplain - [ ] text")).toBe(3);
  });
});

describe("Property 13: No hook can push, publish or deploy", () => {
  const FORBIDDEN = ["git push", "gh workflow", "gh api", "publish", "deploy"];
  const files = readdirSync(HOOKS_DIR).filter((file) => file.endsWith(".json"));

  for (const file of files) {
    it(`${file}: no prompt or command holds a forbidden word`, () => {
      for (const hook of load(file).hooks ?? []) {
        const text = `${hook.action?.command ?? ""}\n${hook.action?.prompt ?? ""}`.toLowerCase();
        for (const word of FORBIDDEN) expect(text, `${file} holds "${word}"`).not.toContain(word);
      }
    });
  }

  it("checks at least the three hook files", () => {
    expect(files.length).toBeGreaterThanOrEqual(3);
  });
});

describe("Property 9: The save hook's matcher picks kit sources only", () => {
  // Feature: kiro-skills-hooks, Property 9: The save hook's matcher picks kit sources only
  const hook = load("test-kit-on-save.json").hooks![0]!;

  it("fires on a file save and runs the script with the saved path", () => {
    expect(hook.trigger).toBe("PostFileSave");
    expect(hook.action?.type).toBe("command");
    expect(hook.action?.command).toContain("node .kiro/hooks/test-kit-package.mjs");
    expect(hook.action?.command).toContain("{{filePath}}");
  });

  it("matches a path exactly when it is a .ts file of core, web or deploy, and the script gives that package's command", async () => {
    const { commandFor } = await loadScript();
    const matcher = new RegExp(hook.matcher!);
    const segment = fc.stringMatching(/^[a-z]{1,8}$/).filter((word) => !["kit", "core", "web", "deploy"].includes(word));
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom("core", "web", "deploy", "station", "mcp-server", "power"),
        fc.array(segment, { minLength: 0, maxLength: 3 }),
        segment,
        fc.constantFrom(".ts", ".md", ".json", ".mjs"),
        fc.constantFrom("/", "\\"),
        fc.constantFrom("", "/Users/someone/repo/", "C:\\repo\\"),
        async (pkg, folders, name, ext, separator, prefix) => {
          const path = `${prefix}kit${separator}${pkg}${separator}${[...folders, name + ext].join(separator)}`;
          const wanted = ["core", "web", "deploy"].includes(pkg) && ext === ".ts";
          expect(matcher.test(path)).toBe(wanted);
          const command = commandFor(path);
          if (wanted) expect(command).toEqual(["pnpm", "exec", "vitest", "run", `kit/${pkg}/`]);
          else expect(command).toBeNull();
        },
      ),
      { numRuns: 200 },
    );
  });

  it("gives nothing for paths outside kit/", async () => {
    const { commandFor, packageOf } = await loadScript();
    const matcher = new RegExp(hook.matcher!);
    for (const path of ["apps/stories/src/app.ts", "site/src/main.ts", "story-library/src/index.ts", "README.md", "", "kit/core", "kit/core/"]) {
      expect(matcher.test(path), path).toBe(false);
      expect(commandFor(path), path).toBeNull();
      expect(packageOf(path), path).toBeNull();
    }
  });
});

describe("Property 10: The hook script runs one package and passes on its code", () => {
  // Feature: kiro-skills-hooks, Property 10: The hook script runs one package and passes on its code
  const node = (args: string[], options: { env?: Record<string, string>; input?: string } = {}) =>
    spawnSync(process.execPath, [SCRIPT, ...args], {
      cwd: ROOT,
      encoding: "utf8",
      input: options.input ?? "",
      env: { ...process.env, ...options.env },
    });

  const fakePnpm = (code: number): string => {
    const dir = mkdtempSync(join(tmpdir(), "fake-pnpm-"));
    const file = join(dir, "pnpm");
    writeFileSync(file, `#!/bin/sh\necho "fake pnpm $@"\nexit ${code}\n`);
    chmodSync(file, 0o755);
    return `${dir}:${process.env["PATH"] ?? ""}`;
  };

  it("--print shows the command for a kit path and runs nothing", () => {
    const run = node(["--print", "kit/core/src/index.ts"]);
    expect(run.status).toBe(0);
    expect(run.stdout.trim()).toBe("pnpm exec vitest run kit/core/");
  });

  it("--print shows nothing for another path and exits 0", () => {
    const run = node(["--print", "apps/stories/src/app.ts"]);
    expect(run.status).toBe(0);
    expect(run.stdout.trim()).toBe("");
  });

  it("reads the path from stdin when the argument is empty or still the template", () => {
    for (const arg of [[], ["{{filePath}}"]]) {
      const run = node(["--print", ...arg], { input: JSON.stringify({ file_path: "kit/web/src/index.ts" }) });
      expect(run.status).toBe(0);
      expect(run.stdout.trim()).toBe("pnpm exec vitest run kit/web/");
    }
  });

  it("reads the path from a tool_input object, at file_path or path", () => {
    // The CLI payload shape is a guess until a live session shows one.
    for (const payload of [{ tool_input: { file_path: "kit/web/src/index.ts" } }, { tool_input: { path: "kit/web/src/index.ts" } }]) {
      const run = node(["--print"], { input: JSON.stringify(payload) });
      expect(run.status).toBe(0);
      expect(run.stdout.trim()).toBe("pnpm exec vitest run kit/web/");
    }
  });

  it("gives nothing for an empty or unusable payload", () => {
    for (const input of ["", "not json", "{}", JSON.stringify({ tool_input: { path: 3 } })]) {
      const run = node(["--print"], { input });
      expect(run.status).toBe(0);
      expect(run.stdout.trim()).toBe("");
    }
  });

  it("exits 1 and writes to stderr when the tests fail", () => {
    const run = node(["kit/deploy/src/index.ts"], { env: { PATH: fakePnpm(1) } });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain("fake pnpm exec vitest run kit/deploy/");
  });

  it("exits 0 when the tests pass", () => {
    const run = node(["kit/deploy/src/index.ts"], { env: { PATH: fakePnpm(0) } });
    expect(run.status).toBe(0);
  });

  it("runs nothing and exits 0 for a path it does not own, even when pnpm would fail", () => {
    const run = node(["site/src/main.ts"], { env: { PATH: fakePnpm(1) } });
    expect(run.status).toBe(0);
    expect(run.stderr).toBe("");
  });
});
