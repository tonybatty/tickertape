// Why this file exists: `kit/deploy/src/index.ts` also exports `emitWorker`, which reads a file with
// `node:fs`, so a browser bundle cannot take the whole index. An app's Vite build maps `@tickertape/deploy`
// here: the same names an app page uses, from the modules that run in a browser.
// Remove it when kit/deploy gets a browser entry of its own (for example `exports["./browser"]`).
export { appBase, appLink, siteAddress, siteBase, siteLink, withBase } from "./kit/deploy/src/paths.js";
export { APP_NAMES, cacheName, clearOwnData, ownsCache, ownsKey, settingsKey } from "./kit/deploy/src/names.js";
export { registerWorker } from "./kit/deploy/src/register.js";
export { isReleaseBuild, storiesForBuild } from "./kit/deploy/src/release.js";
