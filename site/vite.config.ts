import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type InlineConfig, type Plugin } from "vite";
// Relative paths, because Vite 5 bundles this file before its aliases apply and cannot load a TypeScript workspace
// package by name. This is the one file of `site/` that reaches into `kit/`. Remove when `kit/deploy` has `exports`.
import {
  appLink,
  formatVersion,
  readBuildVersion,
  siteBase,
  stampPage,
  viteSettings,
} from "../kit/deploy/src/index.js";
import type { BuildVersion } from "../kit/deploy/src/index.js";
import { COMPONENTS } from "../kit/core/src/components/index.js";
import { GALLERY_TEXT } from "./src/gallery-text";
import { PLAYGROUND_TEXT } from "./src/playground-text";
import { REPO_STEPS, REPO_URL, SITE_TEXT, BROWSER_LINE, paperLineFor } from "./src/copy";
import { escapeHtml, fillPage } from "./src/fill-page";

type Env = Record<string, string | undefined>;

const SITE_ROOT = fileURLToPath(new URL(".", import.meta.url));
const DEFAULT_HELLO = fileURLToPath(new URL("./src/hello-document.ts", import.meta.url));
const DEFAULT_SECTIONS = fileURLToPath(new URL("../apps/brief/src/receipt/sections.ts", import.meta.url));
const BROWSER_DEPLOY = fileURLToPath(new URL("../deploy-browser-entry.ts", import.meta.url));

function unwrap<T>(result: { ok: true; value: T } | { ok: false; field?: string; message: string }): T {
  if (!result.ok) throw new Error(result.message);
  return result.value;
}

function readText(path: string, what: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch {
    throw new Error(`${what} could not be read: ${path}`);
  }
}

/** The Section ids of the Morning Paper: the string literals of the `SECTION_ORDER` array. */
export function readSectionIds(text: string, path: string): string[] {
  const array = /SECTION_ORDER[^=]*=\s*\[([^\]]*)\]/.exec(text);
  const ids = array === null ? [] : [...array[1]!.matchAll(/"([A-Za-z0-9_]+)"/g)].map((m) => m[1]!);
  if (ids.length === 0) throw new Error(`No SECTION_ORDER with Section ids was found in ${path}.`);
  return ids;
}

/** The playground page: its words, the links home and to the repository, and the version. */
function playgroundPage(html: string, version: BuildVersion): string {
  const filled = fillPage(html, {
    "%PG_TITLE%": PLAYGROUND_TEXT.title,
    "%PG_LEDE%": PLAYGROUND_TEXT.lede,
    "%PG_BACK%": PLAYGROUND_TEXT.back,
    "%LINK_HOME%": siteBase(),
    "%PG_EXAMPLES_LABEL%": PLAYGROUND_TEXT.examplesLabel,
    "%PG_BOX_LABEL%": PLAYGROUND_TEXT.boxLabel,
    "%PG_NOSCRIPT%": PLAYGROUND_TEXT.noScript,
    "%LINK_REPO%": REPO_URL,
    "%FOOTER_REPO%": SITE_TEXT.footerRepo,
    "%LINK_LICENCE%": `${REPO_URL}/blob/master/LICENSE`,
    "%FOOTER_LICENCE%": SITE_TEXT.footerLicence,
  });
  if (!filled.ok) throw new Error(filled.message);
  return unwrap(stampPage(filled.html, version));
}

/** The gallery page: its words, the links, the version, and one figure for each piece of `COMPONENTS`, from the list itself. */
function galleryPage(html: string, version: BuildVersion): string {
  const figures = COMPONENTS.map(({ name }) => {
    const canvas = (look: "everyday" | "halloween"): string =>
      `<figure><canvas data-piece="${escapeHtml(name)}" data-look="${look}" role="img" aria-label="${escapeHtml(name)}, ${GALLERY_TEXT[look]}" width="384" height="48"></canvas><figcaption>${GALLERY_TEXT[look]}</figcaption></figure>`;
    return `<article class="piece"><h2>${escapeHtml(name)}</h2><div class="looks">${canvas("everyday")}${canvas("halloween")}</div></article>`;
  }).join("\n");
  const filled = fillPage(html, {
    "%GL_TITLE%": GALLERY_TEXT.title,
    "%GL_LEDE%": GALLERY_TEXT.lede,
    "%GL_BACK%": GALLERY_TEXT.back,
    "%GL_NOSCRIPT%": GALLERY_TEXT.noScript,
    "%LINK_HOME%": siteBase(),
    "%LINK_REPO%": REPO_URL,
    "%FOOTER_REPO%": SITE_TEXT.footerRepo,
    "%LINK_LICENCE%": `${REPO_URL}/blob/master/LICENSE`,
    "%FOOTER_LICENCE%": SITE_TEXT.footerLicence,
  });
  if (!filled.ok) throw new Error(filled.message);
  return unwrap(stampPage(filled.html.replace("<!--PIECES-->", figures), version));
}

export interface SitePluginOptions {
  version: BuildVersion;
  /** Tests only: another file to show and to run as the Hello_Document. */
  helloDocumentPath?: string;
  /** Tests only: another file to read the Morning Paper's Section ids from. */
  briefSectionsPath?: string;
}

/** Fills the page, stamps the version, and makes the shown code and the run code one file. */
export function tickertapePage(o: SitePluginOptions): Plugin {
  const helloPath = o.helloDocumentPath ?? DEFAULT_HELLO;
  const sectionsPath = o.briefSectionsPath ?? DEFAULT_SECTIONS;
  return {
    name: "tickertape-page",
    // Before Vite's own resolver, which would find ./hello-document first.
    enforce: "pre",
    resolveId(source, importer) {
      if (o.helloDocumentPath === undefined) return null;
      return source === "./hello-document" && importer?.endsWith("hello-receipt.ts") === true ? helloPath : null;
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, context) {
        if (context.filename.replace(/\\/g, "/").endsWith("/playground/index.html")) return playgroundPage(html, o.version);
        if (context.filename.replace(/\\/g, "/").endsWith("/gallery/index.html")) return galleryPage(html, o.version);
        const code = readText(helloPath, "The Hello_Document").replace(/\n$/, "");
        if (code.trim() === "") throw new Error(`The Hello_Document is empty: ${helloPath}`);
        const line = paperLineFor(readSectionIds(readText(sectionsPath, "The Morning Paper's sections file"), sectionsPath));
        if (!line.ok) throw new Error(line.message);
        const step = (i: number): string => REPO_STEPS[i]?.text ?? "";
        const filled = fillPage(html, {
          "%SENTENCE%": SITE_TEXT.sentence,
          "%DATE_EDITION%": SITE_TEXT.dateEdition,
          "%DATE_FALLBACK%": SITE_TEXT.dateFallback,
          "%DATE_PRICE%": SITE_TEXT.datePrice,
          "%LEAD_BODY%": SITE_TEXT.leadBody,
          "%STORIES_NAME%": SITE_TEXT.storiesName,
          "%STORIES_LINE%": SITE_TEXT.storiesLine,
          "%STORIES_LINK%": SITE_TEXT.storiesLink,
          "%LINK_HOME%": siteBase(),
          "%LINK_STORIES%": appLink("stories"),
          "%PAPER_NAME%": SITE_TEXT.paperName,
          "%PAPER_LINE%": line.text,
          "%PAPER_LINK%": SITE_TEXT.paperLink,
          "%LINK_PAPER%": appLink("paper"),
          "%BROWSER_LINE%": BROWSER_LINE,
          "%HELLO_CAPTION%": SITE_TEXT.helloCaption,
          "%HELLO_CODE%": code,
          "%USE_TITLE%": SITE_TEXT.useTitle,
          "%USE_INTRO%": SITE_TEXT.useIntro,
          "%STEP_1%": step(0),
          "%STEP_2%": step(1),
          "%STEP_3%": step(2),
          "%STEP_4%": step(3),
          "%STEP_5%": step(4),
          "%LINK_REPO%": REPO_URL,
          "%FOOTER_REPO%": SITE_TEXT.footerRepo,
          "%LINK_LICENCE%": `${REPO_URL}/blob/master/LICENSE`,
          "%FOOTER_LICENCE%": SITE_TEXT.footerLicence,
          "%LINK_PLAYGROUND%": `${siteBase()}playground/`,
          "%FOOTER_PLAYGROUND%": PLAYGROUND_TEXT.footerPlayground,
          "%LINK_GALLERY%": `${siteBase()}gallery/`,
          "%FOOTER_GALLERY%": GALLERY_TEXT.footerGallery,
        });
        if (!filled.ok) throw new Error(filled.message);
        return unwrap(stampPage(filled.html, o.version));
      },
    },
  };
}

export interface SiteConfigOptions extends Omit<SitePluginOptions, "version"> {
  env: Env;
  outDir?: string;
  now?: () => Date;
}

/** The Vite configuration of the site. The tests call `build(siteConfig(...))` themselves. */
export function siteConfig(o: SiteConfigOptions): InlineConfig {
  const version = unwrap(readBuildVersion(o.env, o.now ?? (() => new Date())));
  const settings = viteSettings("site", formatVersion(version));
  return {
    root: SITE_ROOT,
    base: settings.base,
    define: settings.define,
    // The same browser entry as the apps. The page itself imports nothing from the deploy package.
    resolve: { alias: { "@tickertape/deploy": BROWSER_DEPLOY } },
    plugins: [
      tickertapePage({
        version,
        ...(o.helloDocumentPath !== undefined ? { helloDocumentPath: o.helloDocumentPath } : {}),
        ...(o.briefSectionsPath !== undefined ? { briefSectionsPath: o.briefSectionsPath } : {}),
      }),
    ],
    build: {
      outDir: o.outDir ?? "dist",
      emptyOutDir: true,
      // Three real pages, so /playground/ and /gallery/ are its own file that survives a refresh and a pasted link.
      rollupOptions: { input: { main: join(SITE_ROOT, "index.html"), playground: join(SITE_ROOT, "playground/index.html"), gallery: join(SITE_ROOT, "gallery/index.html") } },
    },
    preview: { host: "127.0.0.1", port: 4173, strictPort: true },
    server: { host: "127.0.0.1", port: 5173, strictPort: true },
  };
}

export default defineConfig(() => siteConfig({ env: process.env as Env }));
