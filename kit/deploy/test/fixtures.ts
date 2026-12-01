import { manifestFor } from "../src/manifest.js";
import { appBase, appLink, siteLink } from "../src/paths.js";
import { emitWorker } from "../src/worker.js";
import { stampPage, VERSION_TOKEN, type BuildVersion } from "../src/version.js";
import type { ArtifactSources } from "../src/artifact.js";
import type { AppName } from "../src/names.js";
import type { FileMap } from "../src/types.js";

export const VERSION: BuildVersion = { commit: "3f9a2c1" + "0".repeat(33), date: "2026-12-03" };

const stamp = (html: string): string => {
  const out = stampPage(html, VERSION);
  if (!out.ok) throw new Error(out.message);
  return out.value;
};

const versionElement = `<p class="build-version" data-build-version>${VERSION_TOKEN}</p>`;

export function fakeSite(): FileMap {
  return {
    "index.html": stamp(`<!doctype html><html><head><link rel="stylesheet" href="/tickertape/assets/site.css"></head><body>
<nav><a href="${appLink("stories")}">Story dispenser</a> <a href="${appLink("paper")}">Morning Paper</a></nav>
${versionElement}
</body></html>`),
    "assets/site.css": "body{margin:0}",
  };
}

export function fakeApp(app: AppName): FileMap {
  const base = appBase(app);
  const manifest = manifestFor(app, {
    name: `Test ${app}`,
    shortName: app,
    themeColor: "#000000",
    backgroundColor: "#ffffff",
    icons: [
      { src: `${base}icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${base}icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
  });
  if (!manifest.ok) throw new Error(manifest.message);
  return {
    "index.html": stamp(`<!doctype html><html><head><link rel="manifest" href="${base}manifest.webmanifest"><script type="module" src="${base}assets/app.js"></script></head><body>
<a href="${siteLink()}">Back to Tickertape</a>
${versionElement}
</body></html>`),
    "assets/app.js": "console.log(1);",
    "manifest.webmanifest": JSON.stringify(manifest.value),
    "icon-192.png": new Uint8Array([1, 2, 3]),
    "icon-512.png": new Uint8Array([4, 5, 6]),
    "sw.js": emitWorker({ app, base, commit: VERSION.commit.slice(0, 7), files: [`${base}index.html`] }),
  };
}

/** Three real builds, or `null` for each name in `without`. */
export function cleanSources(without: Array<"site" | AppName> = []): ArtifactSources {
  return {
    site: without.includes("site") ? null : fakeSite(),
    stories: without.includes("stories") ? null : fakeApp("stories"),
    paper: without.includes("paper") ? null : fakeApp("paper"),
  };
}
