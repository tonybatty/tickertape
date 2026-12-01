export interface MemFiles {
  files: Record<string, string>;
  readFile(path: string): string | null;
  exists(path: string): boolean;
  list(prefix?: string): string[];
}

/** An in-memory set of files, keyed by path. */
export function memFiles(files: Record<string, string> = {}): MemFiles {
  return {
    files,
    readFile: (path) => files[path] ?? null,
    exists: (path) => path in files,
    list: (prefix = "") => Object.keys(files).filter((p) => p.startsWith(prefix)),
  };
}
