import type { JSDOM } from "jsdom";
import IndexPage from "../../src/pages/index.astro";
import { mountBoardPage, type BoardPageController, type BoardPageOptions } from "../../src/scripts/board-page";
import { loadPage, renderAstro, type PageOptions } from "./render";
import { KEYS } from "../../src/lib/storage";
import { PREQUEL_SEED_MARKER } from "../../src/lib/seed";

let cachedHtml: string | undefined;
/** The board page markup is static, so it is rendered once per test file. */
export async function boardHtml(): Promise<string> {
  cachedHtml ??= await renderAstro(IndexPage);
  return cachedHtml;
}

export interface BoardHarness {
  dom: JSDOM;
  window: JSDOM["window"];
  document: Document;
  controller: BoardPageController;
  /** An element by id (throws when missing). */
  $<T extends HTMLElement = HTMLElement>(id: string): T;
  cards(): HTMLElement[];
  card(id: string): HTMLElement;
  toasts(): string[];
  click(target: Element | string): void;
  type(target: HTMLInputElement | string, text: string): void;
  submit(form: HTMLFormElement | string): void;
  press(target: Element | Document | string, key: string, init?: KeyboardEventInit): void;
  /** Adds links through the visible form, as a visitor would. */
  paste(text: string): void;
  idle(): Promise<void>;
  /** Persisted JSON for a storage key. */
  stored<T = unknown>(key: string): T | null;
}

export interface OpenBoardOptions extends PageOptions {
  /** TMDB key for this "build"; empty means a keyless build. Defaults to a fixture key. */
  tmdbKey?: string;
  /** Opt into a genuine first visit instead of the suite's no-seed default. */
  seed?: boolean;
  mount?: Omit<BoardPageOptions, "window" | "tmdbKey">;
}

/** Renders the board page, loads it into a fresh JSDOM, and mounts the controller with fast queue pacing. */
export async function openBoard(options: OpenBoardOptions = {}): Promise<BoardHarness> {
  const storage = { ...(options.storage ?? {}) };
  if (!options.storageUnavailable) {
    if (options.seed) {
      delete storage[KEYS.board];
      delete storage[KEYS.seed];
    } else if (storage[KEYS.seed] === undefined) {
      storage[KEYS.seed] = PREQUEL_SEED_MARKER;
    }
  }
  const dom = loadPage(await boardHtml(), { ...options, storage });
  const { window } = dom;
  const { document } = window;
  const controller = mountBoardPage({
    window: window as unknown as BoardPageOptions["window"],
    tmdbKey: options.tmdbKey ?? "test-key",
    queue: { gap: 0, jitter: 0 },
    toastDuration: 0,
    ...options.mount,
  });

  const byId = <T extends HTMLElement>(id: string): T => {
    const node = document.getElementById(id);
    if (!node) throw new Error(`#${id} not found`);
    return node as T;
  };
  const resolve = <T extends Element>(target: T | string): T => (typeof target === "string" ? (byId(target) as unknown as T) : target);
  const harness: BoardHarness = {
    dom,
    window,
    document,
    controller,
    $: byId,
    cards: () => [...document.querySelectorAll<HTMLElement>("#movie-grid > .menu__card")],
    card(id) {
      const found = harness.cards().find((c) => c.dataset.id === id);
      if (!found) throw new Error(`card ${id} not on the board`);
      return found;
    },
    toasts: () => [...document.querySelectorAll("#toast-region .toast__text")].map((n) => n.textContent ?? ""),
    click(target) {
      resolve(target).dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
    },
    type(target, text) {
      const input = resolve(target);
      input.value = text;
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    },
    submit(form) {
      resolve(form).dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
    },
    press(target, key, init = {}) {
      const node = typeof target === "string" ? byId(target) : target;
      node.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
    },
    paste(text) {
      harness.type("imdb-input", text);
      harness.submit("adder-form");
    },
    idle: () => controller.idle(),
    stored<T>(key: string): T | null {
      const raw = window.localStorage.getItem(key);
      return raw === null ? null : (JSON.parse(raw) as T);
    },
  };
  return harness;
}

/** A card's visible text pieces, for compact assertions. */
export function cardView(card: HTMLElement) {
  const text = (sel: string) => card.querySelector(sel)?.textContent?.replace(/\s+/g, " ").trim() ?? null;
  const visible = (sel: string) => {
    const node = card.querySelector<HTMLElement>(sel);
    return node !== null && !node.hidden;
  };
  return {
    title: text(".menu__title"),
    year: text(".badge--year"),
    score: visible(".badge--score") ? text(".badge--score") : null,
    imdb: card.querySelector<HTMLAnchorElement>(".badge--imdb")?.getAttribute("href") ?? null,
    tmdb: visible(".badge--tmdb") ? (card.querySelector<HTMLAnchorElement>(".badge--tmdb")?.getAttribute("href") ?? null) : null,
    details: card.querySelector<HTMLAnchorElement>(".badge--details")?.getAttribute("href") ?? null,
    poster: card.querySelector<HTMLImageElement>(".menu__poster")?.getAttribute("src") ?? null,
    votes: card.dataset.votes ?? "0",
    loading: card.querySelector(".menu__poster-skeleton") !== null,
  };
}
