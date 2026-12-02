import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The repo root: this file is `kit/core/test/kiro/helpers.ts`. */
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");

export const SKILLS_DIR = join(ROOT, ".kiro", "skills");
export const HOOKS_DIR = join(ROOT, ".kiro", "hooks");
export const EXAMPLE_PATH = join(SKILLS_DIR, "compose-receipt", "references", "example-receipt.json");

export const SKILL_NAMES = ["compose-receipt", "start-third-app"] as const;

export const read = (path: string): string => readFileSync(path, "utf8");
export const exists = (relative: string): boolean => existsSync(join(ROOT, relative));
export const skillPath = (name: string): string => join(SKILLS_DIR, name, "SKILL.md");

export function readJson(path: string): unknown {
  return JSON.parse(read(path));
}

export function rootScripts(): Record<string, string> {
  const parsed = readJson(join(ROOT, "package.json")) as { scripts?: Record<string, string> };
  return parsed.scripts ?? {};
}

/** The names of the workspace packages under `kit/` and `apps/`, plus the two top-level ones. */
export function workspacePackageNames(): string[] {
  const names: string[] = [];
  const folders = [
    ...readdirSync(join(ROOT, "kit")).map((name) => join("kit", name)),
    ...readdirSync(join(ROOT, "apps")).map((name) => join("apps", name)),
    "story-library",
    "site",
  ];
  for (const folder of folders) {
    const file = join(ROOT, folder, "package.json");
    if (!existsSync(file)) continue;
    const parsed = readJson(file) as { name?: string };
    if (parsed.name !== undefined) names.push(parsed.name);
  }
  return names;
}

export interface Frontmatter {
  fields: Record<string, string>;
  body: string;
}

/** Reads the block between the first two `---` lines as `key: value` lines. Returns null when there is none. */
export function parseFrontmatter(text: string): Frontmatter | null {
  const lines = text.split("\n");
  if (lines[0]?.trim() !== "---") return null;
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (end < 0) return null;
  const fields: Record<string, string> = {};
  for (const line of lines.slice(1, end)) {
    const match = /^([A-Za-z][A-Za-z0-9_-]*):\s*(.*)$/.exec(line);
    if (match !== null) fields[match[1]!] = match[2]!.trim();
  }
  return { fields, body: lines.slice(end + 1).join("\n") };
}

/** Every `inline code` token in the text. */
export function backticked(text: string): string[] {
  return [...text.matchAll(/`([^`\n]+)`/g)].map((match) => match[1]!);
}

/** The text under a `## <title>` heading, up to the next `## ` heading. Empty when the heading is missing. */
export function section(body: string, title: string): string {
  const lines = body.split("\n");
  const start = lines.findIndex((line) => line.trim() === `## ${title}`);
  if (start < 0) return "";
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  return (end < 0 ? rest : rest.slice(0, end)).join("\n");
}

export interface PieceSection {
  name: string;
  options: string[];
}

/** The `### \`piece\`` headings of a text, each with the names of its `- \`option\`` bullets. */
export function pieceSections(text: string): PieceSection[] {
  const pieces: PieceSection[] = [];
  for (const line of text.split("\n")) {
    const heading = /^### `([^`]+)`\s*$/.exec(line);
    if (heading !== null) {
      pieces.push({ name: heading[1]!, options: [] });
      continue;
    }
    const bullet = /^- `([^`]+)`/.exec(line);
    if (bullet !== null && pieces.length > 0) pieces[pieces.length - 1]!.options.push(bullet[1]!);
  }
  return pieces;
}
