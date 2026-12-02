// Lets Node run the mockup scripts: "./x.js" means x.ts, and @tickertape/deploy (which has no main file, the apps
// reach it through a Vite alias) points at its source.
import { register } from "node:module";
import { pathToFileURL } from "node:url";

register("../../kit/core/scripts/resolve-ts.mjs", import.meta.url);
register(
  "data:text/javascript," +
    encodeURIComponent(`export async function resolve(s, c, n) { if (s === "@tickertape/deploy") return { url: ${JSON.stringify(
      pathToFileURL(new URL("../../kit/deploy/src/index.ts", import.meta.url).pathname).href,
    )}, shortCircuit: true }; return n(s, c); }`),
  import.meta.url,
);
