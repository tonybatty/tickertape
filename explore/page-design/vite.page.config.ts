import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { formatVersion } from "../../kit/deploy/src/index.js";
import { siteConfig, tickertapePage } from "../../site/vite.config";

// Builds one page of the mockups (shoot.ts sets PAGE, VERSION and OUTDIR). Not part of an app or the site.
// before = the real page, A and B = the copies in this folder, built with the same plugin and the same kit.

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const page = process.env["PAGE"] ?? "site";
const version = process.env["VERSION"] ?? "before";
const outDir = process.env["OUTDIR"] ?? here(".build/out");
const VERSION = { commit: "explore", date: "2026-12-02" };

/** Fills the two address tokens and the version in the copy of the Morning Paper's page. */
function paperTokens(): Plugin {
  return {
    name: "paper-tokens",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => html.split("%APP_BASE%").join("/").split("%HOME_HREF%").join("#").split("%BUILD_VERSION%").join(formatVersion(VERSION)),
    },
  };
}

export default defineConfig(() => {
  if (version === "before") {
    // The real site: its home page and its gallery.
    return siteConfig({ env: {}, outDir });
  }
  const root = here(`${page}-${version}`);
  const input = page === "gallery" ? join(root, "gallery/index.html") : join(root, "index.html");
  return {
    root,
    base: "/",
    resolve: { alias: { "@tickertape/deploy": here("../../deploy-browser-entry.ts") } },
    define: { __TICKERTAPE_VERSION__: JSON.stringify(formatVersion(VERSION)), __TICKERTAPE_RELEASE__: false },
    plugins: page === "paper" ? [paperTokens()] : [tickertapePage({ version: VERSION, helloDocumentPath: join(root, "src/hello-document.ts") })],
    build: { outDir, emptyOutDir: true, rollupOptions: { input } },
    preview: { host: "127.0.0.1" },
    server: { host: "127.0.0.1", fs: { strict: false } },
  };
});
