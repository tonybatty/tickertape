import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The repo root: this file is `kit/core/test/judge-pack/repo.ts`. */
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");

export const read = (path: string): string => readFileSync(join(ROOT, path), "utf8");
export const exists = (path: string): boolean => existsSync(join(ROOT, path));
export const readme = (): string => read("README.md");
export const facts = (): string => read("docs/write-up-facts.md");

/** The names in a folder of the repo. */
export const names = (path: string): string[] => readdirSync(join(ROOT, path));

export const folders = (path: string): string[] => names(path).filter((name) => statSync(join(ROOT, path, name)).isDirectory());

/** Every file under a folder, as absolute paths. */
export function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

/** Runs `git` with an argument array, never a shell string. Throws when git fails. */
export const git = (...args: string[]): string => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });

export const commitExists = (hash: string): boolean => {
  try {
    git("cat-file", "-e", `${hash}^{commit}`);
    return true;
  } catch {
    return false;
  }
};
