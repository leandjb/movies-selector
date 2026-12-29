import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
  site: "https://leandjb.github.io",
  base: "/movies-selector",
  trailingSlash: "always",
  vite: {
    build: {
      target: "chrome79",
      cssTarget: "chrome79",
      rolldownOptions: {
        transform: {
          target: "chrome79",
        },
      },
    },
  },
  // The accessibility suite builds a keyed and a keyless copy side by side; normal builds use ./dist.
  outDir: process.env.ASTRO_OUT_DIR ?? "./dist",
});
