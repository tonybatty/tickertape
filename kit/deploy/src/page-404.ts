import { pageShell } from "./page-shell.js";
import { siteLink, SITE_SETTING } from "./paths.js";
import type { SiteSetting } from "./site-setting.js";
import type { BuildVersion } from "./version.js";

/**
 * The page GitHub shows for any address that does not exist, at any depth.
 * Its addresses are absolute, so it works wherever it is shown.
 */
export function render404(version: BuildVersion, setting: SiteSetting = SITE_SETTING): string {
  const body = `<h1>We could not find that page</h1>
<ol>
<li>Check the address for a typo.</li>
<li>Go to Tickertape and start again.</li>
</ol>
<p><a href="${siteLink(setting)}">Go to Tickertape</a></p>`;
  return pageShell({ title: "Page not found - Tickertape", body, version });
}
