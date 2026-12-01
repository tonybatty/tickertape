import { readFileSync } from "node:fs";
import vm from "node:vm";
import { appBase } from "../src/paths.js";
import type { AppName } from "../src/names.js";
import type { WorkerConfig } from "../src/worker-core.js";
import { fakeWorkerScope, type FakeRoute, type FakeWorkerScope } from "./fakes/index.js";

export const ORIGIN = "https://example.test";

const core = readFileSync(new URL("../src/worker-core.js", import.meta.url), "utf8");

/** Run the worker core in a fresh context that holds only globalThis and the scope, and start it. */
export function startWorker(
  config: WorkerConfig,
  options: { caches?: string[]; routes?: Record<string, FakeRoute> } = {},
): FakeWorkerScope {
  const scope = fakeWorkerScope(ORIGIN, options);
  const context = vm.createContext({ self: scope });
  vm.runInContext(`${core}\ncreateTickertapeWorker(${JSON.stringify(config)}, self);`, context);
  return scope;
}

export function config(app: AppName, files: string[] = [], commit = "3f9a2c1"): WorkerConfig {
  return { app, base: appBase(app), commit, files };
}

export function ok(body = "x"): FakeRoute {
  return { body, status: 200, type: "basic" };
}
