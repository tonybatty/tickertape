import { siteAddress, SITE_SETTING } from "./paths.js";
import type { SiteSetting } from "./site-setting.js";

// Link previews (a11y-speed-previews spec, Requirement 4). Each page source holds its own <title> and
// meta description. The assembly adds the Open Graph and Twitter tags from them, because the absolute address
// may be made in one place only (deploy-workflow, Property 4).

/** The pages that get a preview, by their path in the Artifact, and the picture each one uses. */
export const PREVIEW_PAGES: Readonly<Record<string, string>> = {
  "index.html": "site",
  "stories/index.html": "stories",
  "paper/index.html": "paper",
  "playground/index.html": "playground",
  "gallery/index.html": "gallery",
};

/** Where the pictures live in the Artifact: `previews/<name>.png`, written by tools/prove/scripts/previews.ts. */
export const PREVIEW_FOLDER = "previews/";

const attr = (text: string): string => text.replace(/&(?!(?:[a-z]+|#\d+);)/gi, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * Add og:title, og:description, og:url, og:image and twitter:card after the page's meta description.
 * Returns the page unchanged when the site has no origin, or the page has no title or no description.
 */
export function addPreviewTags(html: string, path: string, setting: SiteSetting = SITE_SETTING): string {
  const name = PREVIEW_PAGES[path];
  const address = siteAddress(setting);
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1]?.trim();
  const described = /<meta name="description" content="([^"]*)"\s*\/?>/.exec(html);
  if (name === undefined || address === null || !title || described === null || described[1] === "") return html;
  const pageUrl = address + path.replace(/index\.html$/, "");
  const tags = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Tickertape" />`,
    `<meta property="og:title" content="${attr(title)}" />`,
    `<meta property="og:description" content="${described[1]}" />`,
    `<meta property="og:url" content="${attr(pageUrl)}" />`,
    `<meta property="og:image" content="${attr(`${address}${PREVIEW_FOLDER}${name}.png`)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];
  const at = described.index + described[0].length;
  return `${html.slice(0, at)}\n    ${tags.join("\n    ")}${html.slice(at)}`;
}
