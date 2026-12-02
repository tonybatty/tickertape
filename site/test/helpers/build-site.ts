import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build, preview } from "vite";
import { storiesConfig } from "../../../apps/stories/vite/plugin";
import { siteConfig, type SiteConfigOptions } from "../../vite.config";

export const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));

async function listFiles(dir: string, from: string = dir): Promise<Map<string, Buffer>> {
  const out = new Map<string, Buffer>();
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) for (const [k, v] of await listFiles(full, from)) out.set(k, v);
    else out.set(full.slice(from.length + 1).split(sep).join("/"), await readFile(full));
  }
  return out;
}

/** A production build, as the workflow makes one: Vitest sets NODE_ENV to "test". */
async function production<T>(work: () => Promise<T>): Promise<T> {
  const before = process.env["NODE_ENV"];
  process.env["NODE_ENV"] = "production";
  try {
    return await work();
  } finally {
    if (before === undefined) delete process.env["NODE_ENV"];
    else process.env["NODE_ENV"] = before;
  }
}

export interface BuiltSite {
  outDir: string;
  /** Each file of the site's output, by path. */
  files: Map<string, Buffer>;
  /** The files of each app's own build output, when `withApps` was asked for. */
  apps: { stories: ReadonlySet<string>; paper: ReadonlySet<string> };
  remove(): Promise<void>;
}

export interface BuildSiteOptions extends Partial<Omit<SiteConfigOptions, "outDir">> {
  /** Also build `apps/stories` and `apps/brief` into temporary folders, to see that their `index.html` exists. */
  withApps?: boolean;
}

/** Builds the site (and, on request, both apps) into temporary folders, with the same configs the workflow uses. */
export async function buildSite(o: BuildSiteOptions = {}): Promise<BuiltSite> {
  const { withApps = false, env = {}, ...rest } = o;
  const outDir = await mkdtemp(join(tmpdir(), "site-build-"));
  const extra: string[] = [];
  const names = { stories: new Set<string>(), paper: new Set<string>() };
  try {
    await production(async () => {
      await build({ configFile: false, logLevel: "silent", ...siteConfig({ env, outDir, ...rest }) });
      if (!withApps) return;
      const storiesOut = await mkdtemp(join(tmpdir(), "stories-build-"));
      extra.push(storiesOut);
      await build({ configFile: false, logLevel: "silent", ...storiesConfig({ env: {}, outDir: storiesOut }) });
      names.stories = new Set((await listFiles(storiesOut)).keys());
      const paperOut = await mkdtemp(join(tmpdir(), "paper-build-"));
      extra.push(paperOut);
      await build({ configFile: join(REPO_ROOT, "apps/brief/vite.config.ts"), logLevel: "silent", build: { outDir: paperOut, emptyOutDir: true } });
      names.paper = new Set((await listFiles(paperOut)).keys());
    });
    const files = await listFiles(outDir);
    return {
      outDir,
      files,
      apps: names,
      remove: () => Promise.all([outDir, ...extra].map((dir) => rm(dir, { recursive: true, force: true }))).then(() => undefined),
    };
  } catch (error) {
    await Promise.all([outDir, ...extra].map((dir) => rm(dir, { recursive: true, force: true })));
    throw error;
  }
}

/** Serves a built folder on 127.0.0.1 with `vite preview`, at the site's own base. */
export async function servePreview(outDir: string): Promise<{ url: string; close(): Promise<void> }> {
  const server = await preview({
    configFile: false,
    logLevel: "silent",
    ...siteConfig({ env: {}, outDir }),
    preview: { host: "127.0.0.1", port: 0, strictPort: false, open: false },
  });
  const local = server.resolvedUrls?.local[0];
  if (local === undefined) throw new Error("The preview server gave no address.");
  return {
    url: new URL(server.config.base, local).href,
    close: () => new Promise<void>((resolve) => server.httpServer.close(() => resolve())),
  };
}
