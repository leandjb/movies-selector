import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { AstroComponentFactory } from "astro/runtime/server/index.js";
import { JSDOM, VirtualConsole } from "jsdom";

export const SITE_URL = "https://leandjb.github.io/movies-selector/";

/** Renders an Astro component to an HTML string with the Container API (the only experimental API we use). */
export async function renderAstro(
  component: AstroComponentFactory,
  options: { props?: Record<string, unknown>; slots?: Record<string, string> } = {},
): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(component, options);
}

export interface PageOptions {
  /** Page URL; defaults to the board page under the site base. */
  url?: string;
  /** `localStorage` entries to seed before any script runs. */
  storage?: Record<string, string>;
  /** Collects uncaught JSDOM listener failures. */
  onJsdomError?: (error: Error) => void;
  /** Initial viewport dimensions, applied before page controllers mount. */
  viewport?: { width: number; height: number };
  /** Makes the window localStorage getter throw as it does in blocked private browsing contexts. */
  storageUnavailable?: boolean;
}

/** Loads rendered HTML into a fresh JSDOM window with an optionally seeded `localStorage`. */
export function loadPage(html: string, options: PageOptions = {}): JSDOM {
  const virtualConsole = options.onJsdomError ? new VirtualConsole().on("jsdomError", options.onJsdomError) : undefined;
  const dom = new JSDOM(html, { url: options.url ?? SITE_URL, pretendToBeVisual: true, virtualConsole });
  if (options.viewport) {
    Object.defineProperties(dom.window, {
      innerWidth: { configurable: true, value: options.viewport.width },
      innerHeight: { configurable: true, value: options.viewport.height },
      matchMedia: {
        configurable: true,
        value: (query: string) => ({
          matches: query === "(orientation: portrait)"
            ? options.viewport!.height > options.viewport!.width
            : false,
          addEventListener() {},
          removeEventListener() {},
        }),
      },
    });
  }
  for (const [key, value] of Object.entries(options.storage ?? {})) dom.window.localStorage.setItem(key, value);
  if (options.storageUnavailable) {
    Object.defineProperty(dom.window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("Storage is blocked.", "SecurityError");
      },
    });
  }
  return dom;
}
