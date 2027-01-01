import { getViteConfig } from "astro/config";
import { defineConfig, type Plugin } from "vitest/config";

/** Vitest forces Vite's `base` to "/", but pages must render under the production base path. */
function productionBase(): Plugin {
  return {
    name: "production-base-url",
    enforce: "pre",
    transform(code) {
      return code.includes("import.meta.env.BASE_URL")
        ? { code: code.replaceAll("import.meta.env.BASE_URL", JSON.stringify("/movies-selector/")), map: null }
        : null;
    },
  };
}

// Optional smoke projects are never part of `pnpm test`.
export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts"],
      reporter: ["text-summary", "text"],
      thresholds: { lines: 90, branches: 90 },
    },
    projects: [
      {
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/unit/**/*.test.ts"],
          globalSetup: ["tests/unit/setup.ts"],
        },
      },
      getViteConfig({
        plugins: [productionBase()],
        test: {
          name: "integration",
          // Astro components only compile for the server, so pages render in Node and are loaded into a JSDOM per test.
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
        },
      }),
      {
        test: {
          name: "a11y",
          environment: "node",
          include: ["tests/a11y/**/*.test.ts"],
          globalSetup: ["tests/a11y/setup.ts"],
          testTimeout: 60_000,
          hookTimeout: 240_000,
          fileParallelism: false,
        },
      },
      {
        test: {
          name: "compose",
          environment: "node",
          include: ["tests/compose/**/*.test.ts"],
          testTimeout: 600_000,
          hookTimeout: 600_000,
        },
      },
      {
        test: {
          name: "toolchain",
          environment: "node",
          include: ["tests/toolchain/**/*.test.ts"],
          testTimeout: 240_000,
          hookTimeout: 240_000,
          fileParallelism: false,
        },
      },
      {
        test: {
          name: "e2e",
          environment: "node",
          include: ["tests/e2e/**/*.test.ts"],
          globalSetup: ["tests/e2e/setup.ts"],
          testTimeout: 120_000,
          hookTimeout: 240_000,
          fileParallelism: false,
        },
      },
      {
        test: {
          name: "e2e-live",
          environment: "node",
          include: ["tests/e2e-live/**/*.test.ts"],
          globalSetup: ["tests/e2e-live/setup.ts"],
          testTimeout: 120_000,
          hookTimeout: 240_000,
          fileParallelism: false,
        },
      },
    ],
  },
});
