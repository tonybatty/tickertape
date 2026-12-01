import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/** The repository root. */
export const ROOT = fileURLToPath(new URL("../../../", import.meta.url));

/** Read every text file under a folder of the repository. Paths are relative to the root. */
export function readTree(folder: string, pattern: RegExp = /\.(ts|js|mjs|json|ya?ml|html|css|vue)$/): Record<string, string> {
  const out: Record<string, string> = {};
  const start = join(ROOT, folder);
  if (!existsSync(start)) return out;
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name === "dist" || name === ".git") continue;
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (pattern.test(name)) out[relative(ROOT, full)] = readFileSync(full, "utf8");
    }
  };
  walk(start);
  return out;
}

/** The scripts of the root package.json, as text, so that a scan can read them. */
export function rootScripts(): Record<string, string> {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { scripts?: Record<string, string> };
  return { "package.json#scripts": Object.values(pkg.scripts ?? {}).join("\n") };
}
