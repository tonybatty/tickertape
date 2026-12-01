import { pageShell } from "./page-shell.js";
import { appLink, siteLink, SITE_SETTING, type BuildName } from "./paths.js";
import type { SiteSetting } from "./site-setting.js";
import type { BuildVersion } from "./version.js";

/**
 * The page that stands where a build does not exist yet, so a publish can go ahead with only some builds.
 * The site's placeholder links to both apps. An app's placeholder links back to the site.
 */
export function renderPlaceholder(name: BuildName, version: BuildVersion, setting: SiteSetting = SITE_SETTING): string {
  const body =
    name === "site"
      ? `<h1>This part of Tickertape is not built yet</h1>
<p>You can try the apps that are ready.</p>
<ul>
<li><a href="${appLink("stories", setting)}">Story dispenser</a></li>
<li><a href="${appLink("paper", setting)}">Morning Paper</a></li>
</ul>`
      : `<h1>This part of Tickertape is not built yet</h1>
<p>Please come back soon.</p>
<p><a href="${siteLink(setting)}">Back to Tickertape</a></p>`;
  return pageShell({
    title: "Not built yet - Tickertape",
    body,
    version,
    rootAttributes: `data-placeholder="${name}"`,
  });
}
