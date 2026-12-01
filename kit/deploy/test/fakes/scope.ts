import { FakeCacheStorage } from "./cache.js";
import { fakeFetch, type FakeFetch, type FakeRoute } from "./fetch.js";
import { FakeResponse } from "./response.js";
import type { ResponseLike } from "../../src/types.js";

type Handler = (event: any) => void;

export interface FakeFetchEvent {
  request: { url: string; method: string; mode: string };
  respondWith(answer: Promise<ResponseLike> | ResponseLike): void;
  waitUntil(work: Promise<unknown>): void;
}

export interface FakeWorkerScope {
  location: { origin: string };
  caches: FakeCacheStorage;
  fetch: FakeFetch;
  Response: typeof FakeResponse;
  URL: typeof URL;
  addEventListener(type: string, handler: Handler): void;
  skipWaiting(): Promise<void>;
  clients: { claim(): Promise<void> };
  /** Every call in order: cache calls and network calls share this log. */
  log: string[];
  /** What the worker asked for, recorded. */
  record: { skipWaiting: number; claim: number; waitUntil: number; respondWith: number };
  handlers: Record<string, Handler[]>;
  /** Fire `install` or `activate` and wait for the work the worker handed to waitUntil. */
  fire(type: "install" | "activate"): Promise<void>;
  /** Fire a fetch event. `handled` is true if the worker called respondWith. */
  fireFetch(
    url: string,
    init?: { method?: string; mode?: string },
  ): Promise<{ handled: boolean; response: ResponseLike | undefined }>;
}

export function fakeWorkerScope(
  origin: string,
  options: { caches?: string[]; routes?: Record<string, FakeRoute> } = {},
): FakeWorkerScope {
  const log: string[] = [];
  const fetchFn = fakeFetch({ ...options.routes }, log);
  const caches = new FakeCacheStorage(options.caches ?? [], fetchFn, log);
  const handlers: Record<string, Handler[]> = {};
  const record = { skipWaiting: 0, claim: 0, waitUntil: 0, respondWith: 0 };

  const scope: FakeWorkerScope = {
    location: { origin },
    caches,
    fetch: fetchFn,
    Response: FakeResponse,
    URL,
    log,
    record,
    handlers,
    addEventListener(type, handler) {
      (handlers[type] ??= []).push(handler);
    },
    async skipWaiting() {
      record.skipWaiting += 1;
    },
    clients: {
      async claim() {
        record.claim += 1;
      },
    },
    async fire(type) {
      const pending: Array<Promise<unknown>> = [];
      for (const handler of handlers[type] ?? []) {
        handler({
          waitUntil(work: Promise<unknown>) {
            record.waitUntil += 1;
            pending.push(work);
          },
        });
      }
      await Promise.all(pending);
    },
    async fireFetch(url, init = {}) {
      let answer: Promise<ResponseLike> | ResponseLike | undefined;
      const event: FakeFetchEvent = {
        request: { url, method: init.method ?? "GET", mode: init.mode ?? "no-cors" },
        respondWith(a) {
          record.respondWith += 1;
          answer = a;
        },
        waitUntil() {},
      };
      for (const handler of handlers["fetch"] ?? []) handler(event);
      return { handled: answer !== undefined, response: answer === undefined ? undefined : await answer };
    },
  };
  return scope;
}
