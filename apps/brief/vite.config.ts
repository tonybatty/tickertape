import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
// Why a path and not the package name: the config is bundled before Vite's aliases apply, and
// `kit/deploy/package.json` has no `exports` (see deploy-entry.ts).
import {
  appBase,
  emitWorker,
  formatVersion,
  isReleaseBuild,
  manifestFor,
  readBuildVersion,
  stampPage,
  viteSettings,
} from "../../deploy-entry.js";

const env = process.env as Record<string, string | undefined>;
const version = readBuildVersion(env, () => new Date());
if (!version.ok) throw new Error(`${version.field}: ${version.message}`);
const versionText = formatVersion(version.value);
const release = isReleaseBuild(env);
const settings = viteSettings("paper", versionText, release);
const base = appBase("paper");

/** Stamps the build version into the page, and writes sw.js and the manifest at build. */
function paperShell(): Plugin {
  return {
    name: "paper-shell",
    transformIndexHtml(html) {
      const stamped = stampPage(html, version.ok ? version.value : { commit: "local", date: "1970-01-01" });
      if (!stamped.ok) throw new Error(stamped.message);
      return stamped.value;
    },
    generateBundle(_options, bundle) {
      const manifest = manifestFor("paper", {
        name: "The Morning Paper",
        shortName: "Morning Paper",
        themeColor: "#1d1b18",
        backgroundColor: "#f4efe6",
        icons: [
          { src: `${base}icon-192.png`, sizes: "192x192", type: "image/png" },
          { src: `${base}icon-512.png`, sizes: "512x512", type: "image/png" },
        ],
      });
      if (!manifest.ok) throw new Error(manifest.message);
      this.emitFile({ type: "asset", fileName: "manifest.webmanifest", source: JSON.stringify(manifest.value, null, 2) });
      const files = [base, ...Object.keys(bundle).map((name) => base + name), `${base}manifest.webmanifest`, `${base}icon-192.png`, `${base}icon-512.png`];
      const commit = version.ok ? version.value.commit.slice(0, 7) : "local";
      this.emitFile({ type: "asset", fileName: "sw.js", source: emitWorker({ app: "paper", base, commit, files }) });
    },
  };
}

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: settings.base,
  define: settings.define,
  resolve: {
    alias: { "@tickertape/deploy": fileURLToPath(new URL("../../deploy-browser-entry.ts", import.meta.url)) },
  },
  plugins: [paperShell()],
  build: { outDir: "dist", emptyOutDir: true },
  preview: { host: "127.0.0.1" },
  server: { host: "127.0.0.1" },
});
