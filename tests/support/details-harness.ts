import type { JSDOM } from "jsdom";
import { mountDetailsPage, type DetailsPageController, type DetailsPageOptions } from "../../src/scripts/details-page";
import DetailsPage from "../../src/pages/movie/index.astro";
import { SITE_URL, loadPage, renderAstro, type PageOptions } from "./render";

let cachedHtml: string | undefined;
export async function detailsHtml(): Promise<string> {
  cachedHtml ??= await renderAstro(DetailsPage);
  return cachedHtml;
}

export interface DetailsHarness {
  dom: JSDOM;
  window: JSDOM["window"];
  document: Document;
  controller: DetailsPageController;
  $<T extends HTMLElement = HTMLElement>(id: string): T;
  click(target: Element | string): void;
  idle(): Promise<void>;
  /** Normalized text of an element. */
  text(target: Element | string): string;
}

export interface OpenDetailsOptions extends PageOptions {
  /** Query string after `movie/?`. Defaults to `id=<id>` when `id` is given. */
  id?: string | null;
  /** A raw query string (without `?`), for pages addressed by `tmdb=` or several parameters. */
  query?: string;
  tmdbKey?: string;
}

export async function openDetails(options: OpenDetailsOptions = {}): Promise<DetailsHarness> {
  const query = options.query !== undefined ? `?${options.query}` : options.id === null ? "" : options.id === undefined ? "" : `?id=${options.id}`;
  const dom = loadPage(await detailsHtml(), { ...options, url: options.url ?? `${SITE_URL}movie/${query}` });
  const { window } = dom;
  const { document } = window;
  const controller = mountDetailsPage({ window: window as unknown as DetailsPageOptions["window"], tmdbKey: options.tmdbKey ?? "test-key" });
  const byId = <T extends HTMLElement>(id: string): T => {
    const node = document.getElementById(id);
    if (!node) throw new Error(`#${id} not found`);
    return node as T;
  };
  const harness: DetailsHarness = {
    dom,
    window,
    document,
    controller,
    $: byId,
    click: (target) => (typeof target === "string" ? byId(target) : target).dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true })),
    idle: () => controller.idle(),
    text: (target) => ((typeof target === "string" ? byId(target) : target).textContent ?? "").replace(/\s+/g, " ").trim(),
  };
  return harness;
}
