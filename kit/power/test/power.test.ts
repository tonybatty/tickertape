import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const POWER = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = join(POWER, "..", "..");
const SKILLS = ["compose-receipt", "start-third-app"];
const TOOLS = ["check_document", "preview_document"];

const json = (path: string) => JSON.parse(readFileSync(path, "utf8")) as Record<string, any>;

function files(root: string, dir = root): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? files(root, full) : [relative(root, full)];
  });
}

describe("Requirement 1: manifest", () => {
  const manifest = json(join(POWER, "plugin.json"));
  it("1.1 has the documented fields", () => {
    expect(manifest.$schema).toBe("https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
    expect(manifest.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(manifest.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(typeof manifest.description).toBe("string");
    expect(manifest.description.length).toBeGreaterThan(0);
    expect(typeof manifest.author?.name).toBe("string");
    expect(Array.isArray(manifest.keywords)).toBe(true);
    expect(manifest.keywords.length).toBeGreaterThan(0);
    for (const k of manifest.keywords) expect(typeof k).toBe("string");
  });
  it("1.2 is named tickertape", () => expect(manifest.name).toBe("tickertape"));
  it("1.3 has the keywords", () => {
    for (const k of ["receipt", "thermal printer", "tickertape", "escpos"]) expect(manifest.keywords).toContain(k);
  });
  it("1.4 names repository and license", () => {
    expect(manifest.repository).toMatch(/^https:\/\/github\.com\//);
    expect(manifest.license).toBe("MIT");
  });
});

describe("Requirement 2: skills", () => {
  it.each(SKILLS)("2.1 and 2.2 %s has a SKILL.md with front matter", (name) => {
    const path = join(POWER, "skills", name, "SKILL.md");
    expect(existsSync(path)).toBe(true);
    const match = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(path, "utf8"));
    expect(match).not.toBeNull();
    const front = match![1]!;
    expect(front).toMatch(new RegExp(`^name: ${name}$`, "m"));
    expect(front).toMatch(/^description: \S/m);
  });
  it.each(SKILLS)("2.3 Property 1: %s is a byte-identical copy", (name) => {
    const source = join(REPO, ".kiro", "skills", name);
    const copy = join(POWER, "skills", name);
    expect(files(copy).sort()).toEqual(files(source).sort());
    for (const file of files(source)) {
      expect(readFileSync(join(copy, file)).equals(readFileSync(join(source, file)))).toBe(true);
    }
  });
  it("2.1 holds no other skill", () => {
    expect(readdirSync(join(POWER, "skills")).sort()).toEqual([...SKILLS].sort());
  });
});

describe("Requirement 3: server", () => {
  const config = json(join(POWER, "mcp.json"));
  const server = config.mcpServers?.tickertape;
  it("3.1 has the schema and one server", () => {
    expect(config.$schema).toBe("https://agent-plugins.org/schemas/1.0.0/mcp.schema.json");
    expect(Object.keys(config.mcpServers)).toEqual(["tickertape"]);
  });
  it("3.2 matches the README entry", () => {
    const readme = readFileSync(join(REPO, "kit", "mcp-server", "README.md"), "utf8");
    const block = /```json\n([\s\S]*?)\n```/.exec(readme)![1]!;
    const entry = JSON.parse(block).mcpServers.tickertape;
    expect(server.type).toBe("stdio");
    expect(server.command).toBe("node");
    expect(server.args).toEqual(entry.args);
    expect(server.autoApprove).toEqual(entry.autoApprove);
    expect(server.autoApprove).toEqual(TOOLS);
  });
  it("3.3 Property 2: every file in args exists", () => {
    const paths = (server.args as string[]).filter((a) => !a.startsWith("--"));
    expect(paths.length).toBeGreaterThan(0);
    for (const p of paths) expect(existsSync(join(REPO, p)), p).toBe(true);
  });
  it("3.4 the autoApprove tools are registered", () => {
    const source = readFileSync(join(REPO, "kit", "mcp-server", "src", "server.ts"), "utf8");
    for (const tool of TOOLS) expect(source).toContain(`"${tool}"`);
  });
  // This used to diff against `master`, which says nothing once merged and fails in a clone with
  // no master ref. The Power ships its own `mcp.json`; nothing in it may write the repo's settings.
  it("3.5 does not change .kiro/settings/mcp.json", () => {
    const own = ["plugin.json", "mcp.json", join("dev.kiro", "INSTRUCTIONS.md")].map((f) => readFileSync(join(POWER, f), "utf8"));
    for (const text of own) expect(text).not.toMatch(/\.kiro\/settings/);
    const src = join(POWER, "src");
    if (existsSync(src)) {
      for (const name of readdirSync(src)) expect(readFileSync(join(src, name), "utf8")).not.toMatch(/\.kiro\/settings/);
    }
  });
});

describe("Requirement 4: overview", () => {
  const text = readFileSync(join(POWER, "dev.kiro", "INSTRUCTIONS.md"), "utf8");
  it("4.1 is short and names both skills and both tools", () => {
    expect(text.trimEnd().split("\n").length).toBeLessThanOrEqual(40);
    for (const name of [...SKILLS, ...TOOLS]) expect(text).toContain(name);
  });
  it("4.2 Property 2: every named skill and tool exists", () => {
    for (const name of SKILLS) expect(existsSync(join(POWER, "skills", name, "SKILL.md"))).toBe(true);
    const source = readFileSync(join(REPO, "kit", "mcp-server", "src", "server.ts"), "utf8");
    for (const tool of TOOLS) expect(source).toContain(`"${tool}"`);
  });
});

describe("Requirement 5: nothing else", () => {
  it("5.1 holds only the documented entries", () => {
    const allowed = ["dev.kiro", "mcp.json", "package.json", "plugin.json", "skills", "src", "test", "tsconfig.json"];
    const found = readdirSync(POWER).filter((n) => n !== "node_modules");
    expect(found.filter((n) => !allowed.includes(n))).toEqual([]);
    expect(readdirSync(join(POWER, "dev.kiro"))).toEqual(["INSTRUCTIONS.md"]);
  });
});
