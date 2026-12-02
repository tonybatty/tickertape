import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Story } from "@tickertape/story-library";
import { build } from "vite";
import { storiesConfig } from "../../vite/plugin.js";

export interface BuiltApp {
  outDir: string;
  remove(): Promise<void>;
}

/** Builds the app into a temporary folder with the same config the workflow uses. */
export async function buildApp(env: Record<string, string | undefined>, stories?: () => readonly Story[]): Promise<BuiltApp> {
  const outDir = await mkdtemp(join(tmpdir(), "stories-build-"));
  // Vitest sets NODE_ENV to "test", and Vite takes `import.meta.env.PROD` from NODE_ENV. A build here must be a
  // production build, as the workflow's is, so the worker registers.
  const before = process.env["NODE_ENV"];
  process.env["NODE_ENV"] = "production";
  try {
    await build({
      configFile: false,
      logLevel: "silent",
      ...storiesConfig({ env, outDir, ...(stories !== undefined ? { stories } : {}) }),
    });
  } catch (error) {
    await rm(outDir, { recursive: true, force: true });
    throw error;
  } finally {
    if (before === undefined) delete process.env["NODE_ENV"];
    else process.env["NODE_ENV"] = before;
  }
  return { outDir, remove: () => rm(outDir, { recursive: true, force: true }) };
}
