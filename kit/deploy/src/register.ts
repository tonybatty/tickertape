import type { AppName } from "./names.js";
import { appBase, SITE_SETTING } from "./paths.js";
import type { SiteSetting } from "./site-setting.js";
import type { ServiceWorkerContainerLike } from "./types.js";

export type RegisterResult = { ok: true; scope: string } | { ok: false; message: string };

/**
 * Register one app's worker, with the app's base as its scope.
 * With no service worker support, or a failed registration, the app works online as normal.
 */
export async function registerWorker(
  app: AppName,
  nav: { serviceWorker?: ServiceWorkerContainerLike },
  setting: SiteSetting = SITE_SETTING,
): Promise<RegisterResult> {
  if (!nav.serviceWorker) {
    return { ok: false, message: "This browser cannot keep the app for offline use. The app still works online." };
  }
  const scope = appBase(app, setting);
  try {
    await nav.serviceWorker.register(`${scope}sw.js`, { scope });
    return { ok: true, scope };
  } catch {
    return { ok: false, message: "The app could not be kept for offline use. It still works online." };
  }
}
