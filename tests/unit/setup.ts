import { join } from "node:path";
import type { TestProject } from "vitest/node";
import { buildSite, cacheDir } from "../support/build";

declare module "vitest" {
  export interface ProvidedContext {
    /** A keyless production build, laid out as `<root>/movies-selector/...` so root-absolute URLs resolve. */
    builtSite: string;
  }
}

/** Builds the keyless site once per run for the tests that inspect build output (base path, impeccable). */
export default async function setup(project: TestProject): Promise<void> {
  const root = cacheDir("unit-site");
  await buildSite(join(root, "movies-selector"), "");
  project.provide("builtSite", root);
}
