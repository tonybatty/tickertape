import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "kit/*/test/**/*.test.ts",
      "apps/*/test/**/*.test.ts",
      "story-library/test/**/*.test.ts",
      "site/test/**/*.test.ts",
    ],
    environment: "node",
  },
});
