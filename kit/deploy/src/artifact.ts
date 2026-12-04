import { render404 } from "./page-404.js";
import { renderPlaceholder } from "./placeholder.js";
import { appBase, SITE_SETTING, siteBase } from "./paths.js";
import { addPreviewTags, PREVIEW_PAGES } from "./preview.js";
import type { AppName } from "./names.js";
import type { SiteSetting } from "./site-setting.js";
import type { FileMap } from "./types.js";
import { formatVersion, VERSION_TOKEN, type BuildVersion } from "./version.js";

export interface ArtifactSources {
  site: FileMap | null;
  stories: FileMap | null;
  paper: FileMap | null;
}

export type AssembleResult = { ok: true; files: FileMap } | { ok: false; source: string; message: string };

const APPS: AppName[] = ["stories", "paper"];

/** The text of build.json. */
export function buildJson(version: BuildVersion): string {
  return JSON.stringify({ commit: version.commit, date: version.date, text: formatVersion(version) }, null, 2) + "\n";
}

function badPath(path: string): boolean {
  return path === "" || path.startsWith("/") || path.includes("\\") || path.split("/").some((s) => s === ".." || s === "." || s === "");
}

/**
 * Put the three builds in one folder: the site at the root, each app under its own name.
 * A build that is `null` gets a placeholder page, so a publish can go ahead with only some builds.
 */
export function assembleArtifact(
  sources: ArtifactSources,
  version: BuildVersion,
  setting: SiteSetting = SITE_SETTING,
): AssembleResult {
  const files: FileMap = {};
  const put = (path: string, content: string | Uint8Array): void => {
    files[path] = content;
  };

  const { site } = sources;
  if (site === null) {
    put("index.html", renderPlaceholder("site", version, setting));
  } else {
    if (!("index.html" in site)) return { ok: false, source: "site", message: "The site build has files but no index.html. Check the site build and try again." };
    for (const [path, content] of Object.entries(site)) {
      if (badPath(path)) return { ok: false, source: "site", message: `The site file "${path}" has a path that leaves its folder.` };
      if (path === "404.html" || path === "build.json") {
        return { ok: false, source: "site", message: `The site file "${path}" would overwrite a file that the assembly writes.` };
      }
      if (APPS.some((app) => path.startsWith(`${app}/`))) {
        return { ok: false, source: "site", message: `The site file "${path}" would land in an app's folder.` };
      }
      put(path, content);
    }
  }

  for (const app of APPS) {
    const source = sources[app];
    if (source === null) {
      put(`${app}/index.html`, renderPlaceholder(app, version, setting));
      continue;
    }
    if (!("index.html" in source)) {
      return { ok: false, source: app, message: `The ${app} build has files but no index.html. Check that build and try again.` };
    }
    for (const [path, content] of Object.entries(source)) {
      if (badPath(path)) return { ok: false, source: app, message: `The ${app} file "${path}" has a path that leaves its folder.` };
      put(`${app}/${path}`, content);
    }
  }

  for (const path of Object.keys(PREVIEW_PAGES)) {
    const page = files[path];
    if (typeof page === "string") put(path, addPreviewTags(page, path, setting));
  }

  put("404.html", render404(version, setting));
  put("build.json", buildJson(version));
  return { ok: true, files };
}

export type ArtifactDefectKind =
  | "missing-file"
  | "missing-version"
  | "stale-token"
  | "wrong-version"
  | "broken-link"
  | "outside-base"
  | "missing-link"
  | "bad-manifest"
  | "bad-404";

export interface ArtifactDefect {
  kind: ArtifactDefectKind;
  file: string;
  detail: string;
}

export interface FoundAddress {
  address: string;
  /** False when the address is not in double quotes, which the finder does not read reliably. */
  doubleQuoted: boolean;
}

/** Every `href` and `src` address in a page. */
export function findAddresses(html: string): FoundAddress[] {
  const out: FoundAddress[] = [];
  const pattern = /(?<![\w-])(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;
  for (const m of html.matchAll(pattern)) {
    if (m[1] !== undefined) out.push({ address: m[1], doubleQuoted: true });
    else out.push({ address: m[2] ?? m[3] ?? "", doubleQuoted: false });
  }
  return out;
}

const TEXT_FILE = /\.(html|js|css|json|webmanifest|txt|svg)$/;

function textOf(content: string | Uint8Array | undefined, path: string): string | null {
  if (content === undefined) return null;
  if (typeof content === "string") return content;
  return TEXT_FILE.test(path) ? new TextDecoder().decode(content) : null;
}

const hasScheme = (address: string): boolean => /^[a-z][a-z0-9+.-]*:/i.test(address) || address.startsWith("//");

const MANIFEST = "manifest.webmanifest";

/** Check an assembled Artifact. It reports every defect it finds and does not stop at the first. */
export function checkArtifact(files: FileMap, setting: SiteSetting = SITE_SETTING): ArtifactDefect[] {
  const defects: ArtifactDefect[] = [];
  const add = (kind: ArtifactDefectKind, file: string, detail: string) => defects.push({ kind, file, detail });
  const site = siteBase(setting);
  const text = (path: string) => textOf(files[path], path);

  // Which required files are missing. A link to one of them is not also reported as broken.
  const missing = new Set<string>();
  const need = (path: string, why: string) => {
    if (!(path in files)) {
      missing.add(path);
      add("missing-file", path, why);
    }
  };
  need("index.html", "The site has no index.html.");
  need("404.html", "GitHub Pages has no 404.html to show.");
  need("build.json", "There is no build.json to say which build this is.");
  const placeholder = (path: string) => /data-placeholder/.test(text(path) ?? "");
  for (const app of APPS) {
    need(`${app}/index.html`, `The ${app} app has no index.html.`);
    if (`${app}/index.html` in files && !placeholder(`${app}/index.html`)) {
      need(`${app}/sw.js`, `The ${app} app has no sw.js.`);
      need(`${app}/${MANIFEST}`, `The ${app} app has no ${MANIFEST}.`);
    }
  }

  // The version in build.json.
  let expectedText: string | null = null;
  const buildRaw = text("build.json");
  if (buildRaw !== null) {
    try {
      const parsed = JSON.parse(buildRaw) as { text?: unknown };
      if (typeof parsed.text === "string") expectedText = parsed.text;
    } catch {
      expectedText = null;
    }
  }

  const ownBase = (path: string): string => {
    for (const app of APPS) if (path.startsWith(`${app}/`)) return appBase(app, setting);
    return site;
  };

  for (const path of Object.keys(files).sort()) {
    const body = text(path);
    if (body === null) continue;
    if (body.includes(VERSION_TOKEN)) add("stale-token", path, `The file still holds ${VERSION_TOKEN}.`);
    if (!path.endsWith(".html")) continue;

    const el = /data-build-version[^>]*>([^<]*)</.exec(body);
    if (!el) add("missing-version", path, "The page has no data-build-version element.");
    else if (expectedText !== null && el[1]!.trim() !== expectedText) {
      add("wrong-version", path, `The page says "${el[1]!.trim()}" and build.json says "${expectedText}".`);
    }

    const is404 = path === "404.html";
    const base = ownBase(path);
    if (is404 && /<script\b/i.test(body)) add("bad-404", path, "The 404 page must load no script.");
    for (const { address, doubleQuoted } of findAddresses(body)) {
      if (address === "" || address.startsWith("#") || hasScheme(address)) continue;
      if (!doubleQuoted) {
        add("broken-link", path, `The address ${address} is not in double quotes, so it cannot be checked.`);
        continue;
      }
      const clean = address.split(/[?#]/)[0]!;
      if (!clean.startsWith("/")) {
        if (is404) add("bad-404", path, `The 404 page uses the relative address ${address}.`);
        else add("outside-base", path, `The address ${address} is not under ${base}.`);
        continue;
      }
      // A page may always link to the site root and to the other apps (the shared header, machine-stories spec). Anything else must sit under the page's own base.
      if (!(clean === site || clean.startsWith(base) || APPS.some((app) => clean.startsWith(appBase(app, setting))))) {
        add("outside-base", path, `The address ${address} is not under ${base}.`);
        continue;
      }
      const target = clean.slice(site.length);
      const resolved = target === "" || target.endsWith("/") ? `${target}index.html` : target;
      if (!(resolved in files) && !missing.has(resolved)) add("broken-link", path, `The address ${address} has no file in the Artifact.`);
    }
    if (is404 && !findAddresses(body).some((a) => a.address === site)) {
      add("bad-404", path, `The 404 page has no link to ${site}.`);
    }
  }

  // Links between the site and the apps.
  const links = (path: string): string[] => findAddresses(text(path) ?? "").map((a) => a.address);
  if ("index.html" in files) {
    for (const app of APPS) {
      if (!links("index.html").includes(appBase(app, setting))) add("missing-link", "index.html", `The site does not link to ${appBase(app, setting)}.`);
    }
  }
  for (const app of APPS) {
    const page = `${app}/index.html`;
    if (page in files && !links(page).includes(site)) add("missing-link", page, `The ${app} app does not link back to ${site}.`);
  }

  // Manifests.
  for (const app of APPS) {
    const path = `${app}/${MANIFEST}`;
    const raw = text(path);
    if (raw === null) continue;
    const base = appBase(app, setting);
    let manifest: { id?: unknown; start_url?: unknown; scope?: unknown; icons?: unknown };
    try {
      manifest = JSON.parse(raw) as typeof manifest;
    } catch {
      add("bad-manifest", path, "The manifest is not valid JSON.");
      continue;
    }
    for (const key of ["id", "start_url", "scope"] as const) {
      if (manifest[key] !== base) add("bad-manifest", path, `${key} must be ${base}.`);
    }
    const icons = Array.isArray(manifest.icons) ? (manifest.icons as Array<{ src?: unknown }>) : [];
    for (const icon of icons) {
      const src = typeof icon.src === "string" ? icon.src : "";
      if (!src.startsWith(site) || !(src.slice(site.length) in files)) add("bad-manifest", path, `The icon ${src} is not in the Artifact.`);
    }
  }

  return defects;
}
