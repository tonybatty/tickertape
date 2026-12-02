import type { StorageLike } from "../../src/settings.js";

export class FakeStorage implements StorageLike {
  readonly data = new Map<string, string>();
  constructor(private readonly options: { throwOnGet?: boolean; throwOnSet?: boolean } = {}) {}
  getItem(key: string): string | null {
    if (this.options.throwOnGet) throw new Error("blocked");
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.options.throwOnSet) throw new Error("full");
    this.data.set(key, value);
  }
  keys(): string[] {
    return [...this.data.keys()].sort();
  }
}
