import { readFileSync } from "node:fs";
import { cacheName } from "./names.js";
import type { WorkerConfig } from "./worker-core.js";

export type { WorkerConfig };

/** The name of the one cache this config makes, such as `stories-shell-3f9a2c1`. */
export function workerCacheName(config: WorkerConfig): string {
  return cacheName(config.app, "shell", config.commit);
}

/**
 * The text of an app's sw.js: the worker core, then one line that starts it with this config.
 * The app's build writes the text to `<dist>/sw.js`.
 */
export function emitWorker(config: WorkerConfig): string {
  const core = readFileSync(new URL("./worker-core.js", import.meta.url), "utf8");
  return `${core}\ncreateTickertapeWorker(${JSON.stringify(config)}, self);\n`;
}
