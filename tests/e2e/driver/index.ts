import type { JourneyBrowser } from "./journey-browser";
import { LegacyChromiumDriver } from "./legacy-chromium-driver";
import { PlaywrightDriver, type PlaywrightEngine } from "./playwright-driver";

export * from "./journey-browser";
export * from "./playwright-driver";
export * from "./legacy-chromium-driver";

export type JourneyEngine = PlaywrightEngine | "chromium79";

export function journeyEngine(): JourneyEngine {
  const engine = process.env.E2E_ENGINE ?? "chromium";
  if (engine === "chromium" || engine === "firefox" || engine === "webkit" || engine === "chromium79") return engine;
  throw new Error(`Unsupported E2E_ENGINE: ${engine}`);
}

export async function createJourneyBrowser(engine = journeyEngine()): Promise<JourneyBrowser> {
  if (engine === "chromium79") return new LegacyChromiumDriver();
  return new PlaywrightDriver(engine);
}
