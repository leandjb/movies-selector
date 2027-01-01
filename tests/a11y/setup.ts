import type { TestProject } from "vitest/node";
import { buildSite, cacheDir, startPreview, type Preview } from "../support/build";
import { assertProjectContainer } from "../support/container";

/** Shaped like a v3 key (32 hex characters) so the build accepts it; never a real credential. */
export const FIXTURE_KEY = "00112233445566778899aabbccddeeff";

declare module "vitest" {
  export interface ProvidedContext {
    /** Base URLs (ending in /movies-selector/) of the keyed and the keyless preview. */
    a11ySites: { keyed: string; keyless: string };
  }
}

const previews: Preview[] = [];

/** Builds the site twice (fixture key and no key), serves each with `astro preview`, and shares the URLs. */
export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  assertProjectContainer("browser-test");
  const keyedDir = cacheDir("a11y-keyed");
  const keylessDir = cacheDir("a11y-keyless");
  await buildSite(keyedDir, FIXTURE_KEY);
  await buildSite(keylessDir, "");
  const [keyed, keyless] = await Promise.all([startPreview(keyedDir), startPreview(keylessDir)]);
  previews.push(keyed, keyless);
  project.provide("a11ySites", { keyed: keyed.url, keyless: keyless.url });
  return async () => {
    await Promise.all(previews.map((p) => p.stop()));
  };
}
