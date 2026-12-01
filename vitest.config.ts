import { configDefaults, defineConfig } from "vitest/config";

// Pick up test files wherever they live. node_modules is excluded by default.
// .worktrees/ holds other branches checked out for parallel builds; their tests belong to those branches.
export default defineConfig({
  test: {
    include: ["**/*.{test,spec}.?(c|m)[jt]s?(x)"],
    exclude: [...configDefaults.exclude, ".worktrees/**"],
    environment: "node",
  },
});
