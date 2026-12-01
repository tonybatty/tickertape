import { defineConfig } from "vitest/config";

// Pick up test files wherever they live. node_modules is excluded by default.
export default defineConfig({
  test: {
    include: ["**/*.{test,spec}.?(c|m)[jt]s?(x)"],
    environment: "node",
  },
});
