import config from "../site.config.json" with { type: "json" };
import type { AppName } from "./names.js";
import { readSiteSetting, type SiteSetting } from "./site-setting.js";
import type { Result } from "./types.js";

function loadSetting(): SiteSetting {
  const result = readSiteSetting(JSON.stringify(config));
  if (!result.ok) throw new Error(`kit/deploy/site.config.json: ${result.field}: ${result.message}`);
  return result.value;
}

/** The setting, read once from `site.config.json`. Functions below take another one as an argument for tests. */
export const SITE_SETTING: SiteSetting = loadSetting();

export type BuildName = "site" | AppName;

/** The base of the whole site. */
export function siteBase(setting: SiteSetting = SITE_SETTING): string {
  return setting.base;
}

/** The base of one app: the site base, the app name and a slash. */
export function appBase(app: AppName, setting: SiteSetting = SITE_SETTING): string {
  return `${setting.base}${app}/`;
}

/** Join a base and a relative path. Refuses a path with a `..` segment or a leading slash. */
export function withBase(base: string, path: string): Result<string> {
  if (path.split("/").some((segment) => segment === "..")) {
    return { ok: false, field: "path", message: `The path "${path}" must not contain "..".` };
  }
  if (path.startsWith("/")) {
    return { ok: false, field: "path", message: `The path "${path}" must be relative to its base.` };
  }
  return { ok: true, value: base + path };
}

/** The `href` that leads to the site. */
export function siteLink(setting: SiteSetting = SITE_SETTING): string {
  return siteBase(setting);
}

/** The `href` that leads to an app. */
export function appLink(app: AppName, setting: SiteSetting = SITE_SETTING): string {
  return appBase(app, setting);
}

/** The full web address of the site, or null until the origin is set. */
export function siteAddress(setting: SiteSetting = SITE_SETTING): string | null {
  return setting.origin === "" ? null : setting.origin + setting.base;
}

/**
 * The settings an app or the site passes to Vite. The version text and the release flag come in as arguments,
 * so this function never reads the environment.
 */
export function viteSettings(
  build: BuildName,
  versionText: string,
  release: boolean = false,
  setting: SiteSetting = SITE_SETTING,
): { base: string; define: { __TICKERTAPE_VERSION__: string; __TICKERTAPE_RELEASE__: boolean } } {
  return {
    base: build === "site" ? siteBase(setting) : appBase(build, setting),
    define: {
      __TICKERTAPE_VERSION__: JSON.stringify(versionText),
      __TICKERTAPE_RELEASE__: release,
    },
  };
}
