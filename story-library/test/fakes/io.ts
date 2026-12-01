import type { CommandData, Io } from "../../src/commands/io.js";
import { fakeHash } from "./records.js";

export interface FakeIoOptions {
  isTTY?: boolean;
  /** Answers handed out, in order, to `ask`. */
  answers?: string[];
  gitName?: string;
  today?: string;
  data?: Partial<CommandData>;
  files?: Record<string, string>;
  cache?: Record<string, string>;
  font?: ReadonlySet<string>;
}

export interface FakeIo extends Io {
  /** Every file written, by path. */
  written: Map<string, string>;
  printed: string[];
  asked: string[];
  cache: Map<string, string>;
  cacheWrites: string[];
}

export function fakeIo(options: FakeIoOptions = {}): FakeIo {
  const answers = [...(options.answers ?? [])];
  const files = new Map(Object.entries(options.files ?? {}));
  const cache = new Map(Object.entries(options.cache ?? {}));
  const written = new Map<string, string>();
  const printed: string[] = [];
  const asked: string[] = [];
  const cacheWrites: string[] = [];
  const font = options.font ?? new Set([..."abcdefghijklmnopqrstuvwxyz ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,;:'\"!?-_\n\u2014\u2019\u00e9"]);
  return {
    isTTY: options.isTTY ?? true,
    ask: async (question) => {
      asked.push(question);
      return answers.shift() ?? "";
    },
    print: (line) => {
      printed.push(line);
    },
    gitUserName: () => options.gitName ?? "Fake Name",
    today: () => options.today ?? "2026-12-02",
    readFile: (path) => {
      const text = written.get(path) ?? files.get(path);
      if (text === undefined) throw new Error(`no such file: ${path}`);
      return text;
    },
    writeFile: (path, text) => {
      written.set(path, text);
    },
    sha256: fakeHash,
    fontCharacters: () => font,
    readCache: (name) => cache.get(name) ?? null,
    writeCache: (name, text) => {
      cache.set(name, text);
      cacheWrites.push(name);
    },
    data: () => ({
      records: options.data?.records ?? [],
      reviews: options.data?.reviews ?? [],
      rejections: options.data?.rejections ?? [],
      picks: options.data?.picks ?? [],
    }),
    written,
    printed,
    asked,
    cache,
    cacheWrites,
  };
}
