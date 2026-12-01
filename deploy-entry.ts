// Why this file exists: `kit/deploy/package.json` has no `exports`, so `@tickertape/deploy` cannot be
// resolved by name. The apps' Vite config, Vitest and TypeScript all map the name to this file.
// Remove it and the three mappings when `kit/deploy/package.json` gets `"exports": { ".": "./src/index.ts" }`.
export * from "./kit/deploy/src/index.js";
