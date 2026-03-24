import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    coverage: {
      provider: "v8",
      enabled: false,
      include: ["src/**/*.ts"],
      exclude: [
        "test/**/*.ts",
        "dist/**/*.js",
        "dist/**/*.d.ts",
        "vitest.config.ts"
      ],
      reporter: ["text", "html", "json"],
      reportsDirectory: "./coverage"
    }
  }
});
