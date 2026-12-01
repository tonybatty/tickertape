import type { ResponseLike } from "../../src/types.js";
import { FakeResponse, keyOf } from "./response.js";

export interface FakeRoute {
  body?: string;
  status?: number;
  type?: string;
}

export interface FakeFetch {
  (request: string | { url: string }): Promise<ResponseLike>;
  /** The routes. A test may add or remove routes between calls. */
  routes: Record<string, FakeRoute>;
  /** When true, every call fails, as with no network. */
  offline: boolean;
  /** Every address asked for, in order. */
  calls: string[];
}

/** Answers from a table of paths. An unknown path, or `offline`, rejects. Never touches the network. */
export function fakeFetch(routes: Record<string, FakeRoute> = {}, log?: string[]): FakeFetch {
  const fn = (async (request: string | { url: string }): Promise<ResponseLike> => {
    const key = keyOf(request);
    fn.calls.push(key);
    log?.push(`fetch:${key}`);
    const route = fn.routes[key];
    if (fn.offline || !route) throw new Error(`no network for ${key}`);
    return new FakeResponse(route.body ?? "", { status: route.status ?? 200, type: route.type ?? "basic" });
  }) as FakeFetch;
  fn.routes = routes;
  fn.offline = false;
  fn.calls = [];
  return fn;
}
