import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { InlineConfig, Plugin } from "vite";
// Relative paths, for the reason given in stories-module.ts.
import {
  appBase,
  emitWorker,
  formatVersion,
  appLink,
  isReleaseBuild,
  manifestFor,
  readBuildVersion,
  siteLink,
  stampPage,
  storiesForBuild,
  viteSettings,
  withBase,
} from "../../../kit/deploy/src/index.js";
import type { BuildVersion } from "../../../kit/deploy/src/index.js";
import { loadStories } from "../../../story-library/src/index.js";
import type { Story } from "../../../story-library/src/index.js";
import { storyPicture } from "../../../story-library/scripts/picture-assets.js";
import { storyLibraryRelease } from "../../../story-library/scripts/release-plugin.js";
import { renderStoriesModule } from "./stories-module.js";

type Env = Record<string, string | undefined>;

const VIRTUAL = "virtual:stories";
const RESOLVED = "\0" + VIRTUAL;
const APP_ROOT = fileURLToPath(new URL("..", import.meta.url));
const BROWSER_DEPLOY = fileURLToPath(new URL("../../../deploy-browser-entry.ts", import.meta.url));

const THEME = "#ebe4d2";

function unwrap<T>(result: { ok: true; value: T } | { ok: false; field?: string; message: string }): T {
  if (!result.ok) throw new Error(result.message);
  return result.value;
}

function listFiles(dir: string, from: string = dir): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listFiles(full, from));
    else out.push(full.slice(from.length + 1).split(sep).join("/"));
  }
  return out.sort();
}

/**
 * The three build jobs of the app: the virtual stories module, the stamped page, and `sw.js` with the manifest.
 * The stories are chosen in Node with `storiesForBuild`, so a Release_Build holds no unreviewed text.
 */
export function storiesPlugin(o: { version: BuildVersion; env: Env; stories?: () => readonly Story[] }): Plugin {
  const base = appBase("stories");
  let outDir = "";
  return {
    name: "stories-shell",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    resolveId(id) {
      return id === VIRTUAL ? RESOLVED : null;
    },
    load(id) {
      if (id !== RESOLVED) return null;
      return renderStoriesModule(o.stories !== undefined ? o.stories() : storiesForBuild(o.env, loadStories), storyPicture);
    },
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const stamped = unwrap(stampPage(html, o.version));
        return stamped
          .split("%MANIFEST_HREF%")
          .join(unwrap(withBase(base, "manifest.webmanifest")))
          .split("%ICON_HREF%")
          .join(unwrap(withBase(base, "icons/icon-192.png")))
          .split("%HOME_HREF%")
          .join(siteLink())
          .split("%STORIES_HREF%")
          .join(appLink("stories"))
          .split("%PAPER_HREF%")
          .join(appLink("paper"));
      },
    },
    closeBundle() {
      if (outDir === "") return;
      const icon = (size: number) => ({ src: unwrap(withBase(base, `icons/icon-${size}.png`)), sizes: `${size}x${size}`, type: "image/png" });
      const manifest = unwrap(
        manifestFor("stories", {
          name: "Story dispenser",
          shortName: "Stories",
          themeColor: THEME,
          backgroundColor: THEME,
          icons: [icon(192), icon(512)],
        }),
      );
      writeFileSync(join(outDir, "manifest.webmanifest"), JSON.stringify(manifest, null, 2));
      const files = [base, ...listFiles(outDir).filter((f) => f !== "sw.js").map((f) => unwrap(withBase(base, f)))];
      writeFileSync(join(outDir, "sw.js"), emitWorker({ app: "stories", base, commit: o.version.commit.slice(0, 7), files }));
    },
  };
}

/** The Vite configuration of the app. The browser test and the build test call `build(storiesConfig(...))` themselves. */
/** `stories` replaces the chosen stories. Only tests pass it, to build a library with a known shape. */
export function storiesConfig(o: { env: Env; outDir?: string; now?: () => Date; stories?: () => readonly Story[] }): InlineConfig {
  const version = unwrap(readBuildVersion(o.env, o.now ?? (() => new Date())));
  const release = isReleaseBuild(o.env);
  const settings = viteSettings("stories", formatVersion(version), release);
  return {
    root: APP_ROOT,
    base: settings.base,
    define: settings.define,
    resolve: {
      // The root browser entry of the deploy package has no node:fs code in it (the Morning Paper uses it too).
      alias: { "@tickertape/deploy": BROWSER_DEPLOY },
    },
    // The second guard of Requirement 1.9: it empties any story file that a later import brings into the bundle.
    plugins: [storyLibraryRelease({ release }) as Plugin, storiesPlugin({ version, env: o.env, ...(o.stories !== undefined ? { stories: o.stories } : {}) })],
    build: { outDir: o.outDir ?? "dist", emptyOutDir: true },
    preview: { host: "127.0.0.1", port: 4174, strictPort: true },
    server: { host: "127.0.0.1", port: 5174, strictPort: true },
  };
}
