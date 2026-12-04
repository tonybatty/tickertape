import { appBase, registerWorker, settingsKey, siteAddress, siteLink } from "@tickertape/deploy";

// The only file that imports @tickertape/deploy. Paths, settings keys, the release flag and the worker
// all come through here.

/** True in the published build. `__TICKERTAPE_RELEASE__` is set by the Vite config and is not set in a test run. */
export const RELEASE_BUILD: boolean = typeof __TICKERTAPE_RELEASE__ === "boolean" ? __TICKERTAPE_RELEASE__ : false;

export { settingsKey };

/** The address of the site, as a link on a page. */
export const siteHref = (): string => siteLink();

/** The full address of the Story dispenser, or null until the site address is set. */
export function storiesAddress(): string | null {
  const site = siteAddress();
  if (site === null) return null;
  const relative = appBase("stories").slice(siteLink().length);
  return site.replace(/\/+$/, "") + "/" + relative.replace(/^\/+/, "");
}

export function registerPaperWorker(nav: Parameters<typeof registerWorker>[1]): ReturnType<typeof registerWorker> {
  return registerWorker("paper", nav);
}
