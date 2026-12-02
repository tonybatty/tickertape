import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

// Pick up test files wherever they live. node_modules is excluded by default.
// .worktrees/ holds other branches checked out for parallel builds; their tests belong to those branches.
export default defineConfig({
  resolve: {
    // `@tickertape/deploy` has no `exports`; see deploy-entry.ts.
    alias: { "@tickertape/deploy": fileURLToPath(new URL("./deploy-entry.ts", import.meta.url)) },
  },
  test: {
    include: ["**/*.{test,spec}.?(c|m)[jt]s?(x)"],
    exclude: [...configDefaults.exclude, ".worktrees/**"],
    environment: "node",
  },
});
