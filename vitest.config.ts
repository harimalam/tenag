import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["tests/setup.ts"],
    testTimeout: 15000,
    // same results on every machine; tests that are about time zones switch TZ themselves
    env: { TZ: "UTC" },
  },
});
