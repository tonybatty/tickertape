// Lets Node run the TypeScript sources: the code imports "./x.js" for files named x.ts.
import { register } from "node:module";

register("./resolve-ts.mjs", import.meta.url);
