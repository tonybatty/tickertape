// The browser entry of @tickertape/deploy: the names an app's page may use. It leaves out everything that reads
// a file (`emitWorker`, the release check, the artifact code), so a Vite bundle for a browser never pulls in `node:fs`.
export { appBase, appLink, siteAddress, siteBase, siteLink, withBase } from "./paths.js";
export { APP_NAMES, cacheName, clearOwnData, ownsCache, ownsKey, settingsKey } from "./names.js";
export { registerWorker } from "./register.js";
export { isReleaseBuild, storiesForBuild } from "./release.js";
