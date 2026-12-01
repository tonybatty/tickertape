import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { FileMap } from "../src/types.js";

const TEXT = /\.(html|js|css|json|webmanifest|txt|svg|map)$/;

/** Read every file under a folder into a map. Paths use forward slashes. Text files become strings. */
export function readFolder(folder: string): FileMap {
  const out: FileMap = {};
  const walk = (dir: string, prefix: string): void => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      const path = prefix + name;
      if (statSync(full).isDirectory()) walk(full, `${path}/`);
      else out[path] = TEXT.test(name) ? readFileSync(full, "utf8") : new Uint8Array(readFileSync(full));
    }
  };
  walk(folder, "");
  return out;
}

/** Replace a folder with the files of a map. */
export function writeFolder(folder: string, files: FileMap): void {
  rmSync(folder, { recursive: true, force: true });
  for (const [path, content] of Object.entries(files)) {
    const full = join(folder, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
}

export function isFolder(path: string): boolean {
  return existsSync(path) && statSync(path).isDirectory();
}
