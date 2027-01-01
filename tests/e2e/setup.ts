import type { TestProject } from "vitest/node";
import { buildSite, cacheDir, startPreview, type Preview } from "../support/build";
import { assertProjectContainer } from "../support/container";

const FIXTURE_KEY = "00112233445566778899aabbccddeeff";

declare module "vitest" {
  export interface ProvidedContext {
    e2eSites: { keyed: string; keyless: string };
  }
}

const previews: Preview[] = [];

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  assertProjectContainer(process.env.E2E_RECORD === "1" ? "e2e-record" : "e2e");
  const recordingKey = process.env.E2E_RECORD === "1" ? process.env.PUBLIC_TMDB_API_KEY : undefined;
  const keyedDir = cacheDir("e2e-keyed");
  const keylessDir = cacheDir("e2e-keyless");
  await buildSite(keyedDir, recordingKey ?? FIXTURE_KEY);
  await buildSite(keylessDir, "");
  const [keyed, keyless] = await Promise.all([startPreview(keyedDir), startPreview(keylessDir)]);
  previews.push(keyed, keyless);
  project.provide("e2eSites", { keyed: keyed.url, keyless: keyless.url });
  return async () => {
    await Promise.all(previews.map((preview) => preview.stop()));
  };
}
