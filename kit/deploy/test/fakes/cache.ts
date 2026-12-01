import type { CacheLike, CacheStorageLike, RequestLike, ResponseLike } from "../../src/types.js";
import { keyOf } from "./response.js";

export type FakeFetcher = (request: string) => Promise<ResponseLike>;

export class FakeCache implements CacheLike {
  readonly entries = new Map<string, ResponseLike>();

  constructor(
    readonly name: string,
    private readonly log: string[],
    private readonly fetcher: FakeFetcher | undefined,
  ) {}

  async match(request: RequestLike): Promise<ResponseLike | undefined> {
    const key = keyOf(request);
    this.log.push(`match:${this.name}:${key}`);
    return this.entries.get(key);
  }

  async put(request: RequestLike, response: ResponseLike): Promise<void> {
    const key = keyOf(request);
    this.log.push(`put:${this.name}:${key}`);
    this.entries.set(key, response);
  }

  /** Like the real addAll: fetch each address, and fail if one fails or is not a 2xx. */
  async addAll(requests: string[]): Promise<void> {
    this.log.push(`addAll:${this.name}`);
    if (!this.fetcher) throw new Error("no network in this fake");
    const answers: Array<[string, ResponseLike]> = [];
    for (const request of requests) {
      const response = await this.fetcher(request);
      if (response.status < 200 || response.status > 299) throw new Error(`bad answer for ${request}`);
      answers.push([keyOf(request), response]);
    }
    for (const [key, response] of answers) this.entries.set(key, response);
  }
}

export class FakeCacheStorage implements CacheStorageLike {
  readonly caches = new Map<string, FakeCache>();
  /** Every call, in order, such as `open:stories-shell-3f9a2c1` or `delete:old`. */
  readonly log: string[];

  constructor(
    names: string[] = [],
    private readonly fetcher?: FakeFetcher,
    log: string[] = [],
  ) {
    this.log = log;
    for (const name of names) this.caches.set(name, new FakeCache(name, this.log, this.fetcher));
  }

  async keys(): Promise<string[]> {
    this.log.push("keys");
    return [...this.caches.keys()];
  }

  async open(name: string): Promise<FakeCache> {
    this.log.push(`open:${name}`);
    let cache = this.caches.get(name);
    if (!cache) {
      cache = new FakeCache(name, this.log, this.fetcher);
      this.caches.set(name, cache);
    }
    return cache;
  }

  async delete(name: string): Promise<boolean> {
    this.log.push(`delete:${name}`);
    return this.caches.delete(name);
  }

  names(): string[] {
    return [...this.caches.keys()];
  }
}
