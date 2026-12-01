import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { bodyFont } from "@tickertape/core";
import type { Io } from "../src/commands/io.js";
import { STORIES } from "../src/data/index.js";
import { PICKS } from "../src/data/picks.js";
import { REJECTIONS } from "../src/data/rejections.js";
import { REVIEWS } from "../src/data/reviews.js";

/** The repository root. Command paths are relative to it. */
const ROOT = resolve(import.meta.dirname, "../..");
const CACHE = resolve(ROOT, "story-library/.cache/gutenberg");

function writeAtomically(file: string, text: string): void {
  mkdirSync(dirname(file), { recursive: true });
  const temporary = `${file}.tmp-${process.pid}`;
  writeFileSync(temporary, text, "utf8");
  renameSync(temporary, file);
}

function localDate(): string {
  const now = new Date();
  const two = (n: number): string => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** The Node version of Io: the terminal, git, the clock, the files, SHA-256 and the font. */
export function nodeIo(): Io {
  return {
    isTTY: Boolean(process.stdin.isTTY),
    ask: async (question) => {
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      try {
        return await rl.question(question);
      } finally {
        rl.close();
      }
    },
    print: (line) => {
      console.log(line);
    },
    gitUserName: () => {
      try {
        return execFileSync("git", ["config", "user.name"], { encoding: "utf8", cwd: ROOT }).trim();
      } catch {
        return "";
      }
    },
    today: localDate,
    readFile: (path) => readFileSync(resolve(ROOT, path), "utf8"),
    writeFile: (path, text) => writeAtomically(resolve(ROOT, path), text),
    sha256: (text) => createHash("sha256").update(text, "utf8").digest("hex"),
    fontCharacters: () => bodyFont.characters,
    readCache: (name) => {
      const file = resolve(CACHE, name);
      return existsSync(file) ? readFileSync(file, "utf8") : null;
    },
    writeCache: (name, text) => writeAtomically(resolve(CACHE, name), text),
    data: () => ({ records: STORIES, reviews: REVIEWS, rejections: REJECTIONS, picks: PICKS }),
  };
}
