import type { StorageLike } from "../../src/types.js";

/** An in-memory localStorage. Keys keep their insertion order. */
export class FakeStorage implements StorageLike {
  readonly map = new Map<string, string>();
  readonly log: string[] = [];

  constructor(keys: string[] = []) {
    for (const key of keys) this.map.set(key, "x");
  }

  get length(): number {
    return this.map.size;
  }

  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.log.push(`set:${key}`);
    this.map.set(key, value);
  }

  removeItem(key: string): void {
    this.log.push(`remove:${key}`);
    this.map.delete(key);
  }

  keys(): string[] {
    return [...this.map.keys()];
  }
}
