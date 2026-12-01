/** What one app's worker needs to know. It is written into the app's sw.js as JSON. */
export interface WorkerConfig {
  /** The app name, such as `stories`. */
  app: string;
  /** The app's base, with a slash at each end. The worker handles only paths under it. */
  base: string;
  /** The first seven characters of the commit. Part of the cache name. */
  commit: string;
  /** Every file to keep for offline use, as a full path under the base. */
  files: string[];
}

export declare function createTickertapeWorker(config: WorkerConfig, scope: unknown): void;
