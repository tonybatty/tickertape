import fc from "fast-check";

export type Path = (string | number)[];
export type Json = Record<string, unknown>;

export function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null;
}

/** Paths to every Part (an object with a string `name`) inside `parts`, `children`, `items` and `variants`. */
export function partPaths(value: unknown, path: Path = [], into: Path[] = []): Path[] {
  if (Array.isArray(value)) {
    value.forEach((item, index) => partPaths(item, [...path, index], into));
  } else if (isObject(value)) {
    if (typeof value["name"] === "string") into.push(path);
    for (const [key, inner] of Object.entries(value)) partPaths(inner, [...path, key], into);
  }
  return into;
}

export function getAt(root: unknown, path: readonly (string | number)[]): unknown {
  let current = root;
  for (const key of path) {
    if (!isObject(current)) return undefined;
    current = (current as Json)[key as string];
  }
  return current;
}

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Returns a copy of `doc` where the Part at `path` is replaced by `change(part)`. */
export function changePart(doc: unknown, path: Path, change: (part: Json) => void): unknown {
  const copy = clone(doc);
  const part = getAt(copy, path);
  if (!isObject(part)) throw new Error("No Part at the path.");
  change(part);
  return copy;
}

/** A value of a different type than `original`, so no option kind accepts it. */
export function wrongTypeFor(original: unknown): unknown {
  return typeof original === "number" ? "not a number" : 42;
}

/** One-character edits of `name`: substitution, deletion and insertion. */
export function oneCharEdits(name: string, letter: string): string[] {
  const edits: string[] = [];
  for (let i = 0; i < name.length; i += 1) {
    edits.push(name.slice(0, i) + letter + name.slice(i + 1));
    edits.push(name.slice(0, i) + name.slice(i + 1));
  }
  edits.push(name + letter);
  return edits.filter((edit) => edit !== name && edit.length > 0);
}

export const letterArbitrary = fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz".split(""));
