import { chromium, type Browser, type BrowserContext, type Page, type Route } from "playwright";
import { inject } from "vitest";
import { imdbId, respond, world } from "../support/world";

export const DESKTOP = { width: 1280, height: 800 } as const;
export const MOBILE = { width: 390, height: 844 } as const;
export const VIEWPORTS = { desktop: DESKTOP, mobile: MOBILE } as const;
export type ViewportName = keyof typeof VIEWPORTS;

export const sites = () => inject("a11ySites");

/** A flat colour image standing in for posters and backdrops, so pixel sampling never depends on artwork. */
const IMAGE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600"><rect width="400" height="600" fill="#52525b"/><circle cx="200" cy="260" r="90" fill="#a1a1aa"/></svg>`;

let browser: Browser | undefined;
export async function launch(): Promise<Browser> {
  browser ??= await chromium.launch();
  return browser;
}
export async function closeBrowser(): Promise<void> {
  await browser?.close();
  browser = undefined;
}

export interface PageSetup {
  viewport?: ViewportName;
  storage?: Record<string, string>;
  reducedMotion?: "reduce" | "no-preference";
  /** Network answers hold until `release()` is called for these ids (to freeze cards in the loading state). */
  hold?: string[];
}

export interface Session {
  context: BrowserContext;
  page: Page;
  release(): void;
  close(): Promise<void>;
}

/** Opens a page with all third-party hosts answered from `world`, and `localStorage` seeded before any script runs. */
export async function openSession(setup: PageSetup = {}): Promise<Session> {
  const context = await (await launch()).newContext({
    viewport: VIEWPORTS[setup.viewport ?? "desktop"],
    reducedMotion: setup.reducedMotion ?? "no-preference",
    serviceWorkers: "block",
  });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  const held = new Set(setup.hold ?? []);

  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, async (route: Route) => {
    const url = new URL(route.request().url());
    if (/^(image\.tmdb\.org|m\.media-amazon\.com)$/.test(url.hostname)) {
      return route.fulfill({ status: 200, contentType: "image/svg+xml", body: IMAGE });
    }
    if (held.size > 0 && [...held].some((id) => url.pathname.includes(id))) await gate;
    world.requests.push(url);
    const reply = respond(url);
    return route.fulfill({
      status: reply.status,
      headers: { "access-control-allow-origin": "*", ...reply.headers },
      contentType: reply.json !== undefined ? "application/json" : "text/plain",
      body: reply.json !== undefined ? JSON.stringify(reply.json) : (reply.text ?? ""),
    });
  });

  const page = await context.newPage();
  if (setup.storage) {
    await page.addInitScript((entries: Record<string, string>) => {
      for (const [k, v] of Object.entries(entries)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    }, setup.storage);
  }
  return { context, page, release, close: () => context.close() };
}

/** Waits for fonts and for every card to leave the loading state (unless some are held on purpose). */
export async function settle(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
}

export function movieFixtures(count: number, options: { failFrom?: number } = {}): void {
  for (let n = 1; n <= count; n += 1) {
    if (options.failFrom !== undefined && n >= options.failFrom) {
      world.tmdb.set(imdbId(n), { status: 500 });
      world.imdb.set(imdbId(n), { status: 500 });
      continue;
    }
    world.tmdb.set(imdbId(n), {
      tmdbId: 1000 + n,
      mediaType: "movie",
      title: `Movie number ${n}`,
      year: 1990 + n,
      rating: 6 + (n % 4) + 0.3,
      details: {
        overview: "A long overview paragraph that describes the story of the film in a few sentences for the details page.",
        genres: ["Action", "Drama"],
        runtime: 100 + n,
        cast: Array.from({ length: 6 }, (_, i) => ({ name: `Actor ${i + 1}`, character: `Character ${i + 1}` })),
        trailerKey: "abc123",
      },
    });
    world.imdb.set(imdbId(n), { title: `Movie number ${n}`, year: 1990 + n, poster: "https://m.media-amazon.com/poster.jpg" });
  }
}

/** A saved board of `count` ready movies (with TMDB data) and votes spread across them. */
export function savedSession(count: number, options: { votes?: Record<string, number>; budget?: number; extra?: Array<Record<string, unknown>> } = {}) {
  const movies = Array.from({ length: count }, (_, i) => ({
    id: imdbId(i + 1),
    title: `Movie number ${i + 1}`,
    year: 1991 + i,
    rating: 6.3 + (i % 4),
    posterUrl: "https://image.tmdb.org/t/p/w500/p.jpg",
    status: "ready",
    source: "tmdb",
    tmdbId: 1001 + i,
    mediaType: "movie",
  }));
  return {
    "shortlistBoard.v1": JSON.stringify([...movies, ...(options.extra ?? [])]),
    "movieVotes.v1": JSON.stringify({ budget: options.budget ?? 10, byId: options.votes ?? {} }),
  };
}

export interface MatrixState {
  name: string;
  /** Opens a session in this state, ready to audit. */
  open(viewport: ViewportName): Promise<Session>;
}

const votesFor = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [imdbId(i + 1), i === 0 ? 4 : 2]));

async function board(viewport: ViewportName, setup: Omit<PageSetup, "viewport"> = {}): Promise<Session> {
  const session = await openSession({ viewport, ...setup });
  await session.page.goto(sites().keyed);
  await settle(session.page);
  return session;
}

/** Every page state the accessibility contract audits (empty, populated, loading and failed, modals, toast, details). */
export const MATRIX: MatrixState[] = [
  { name: "empty board", open: (viewport) => board(viewport) },
  {
    name: "populated board",
    async open(viewport) {
      movieFixtures(6);
      return board(viewport, { storage: savedSession(6, { votes: votesFor(3) }) });
    },
  },
  {
    name: "board with loading and failed cards",
    async open(viewport) {
      movieFixtures(5);
      world.tmdb.set(imdbId(4), { status: 500 });
      world.imdb.set(imdbId(4), { status: 500 });
      const extra = [
        { id: imdbId(4), title: null, year: null, rating: null, posterUrl: null, status: "error" },
        { id: imdbId(6), title: null, year: null, rating: null, posterUrl: null, status: "loading" },
      ];
      const session = await openSession({ viewport, hold: [imdbId(6)], storage: savedSession(3, { votes: votesFor(2), extra }) });
      await session.page.goto(sites().keyed);
      await session.page.waitForSelector(`[data-id="${imdbId(4)}"] .menu__title:has-text("Unavailable")`);
      await session.page.evaluate(() => document.fonts.ready);
      return session;
    },
  },
  {
    name: "open winner modal",
    async open(viewport) {
      movieFixtures(4);
      const session = await board(viewport, { storage: savedSession(4, { budget: 6, votes: { [imdbId(1)]: 3, [imdbId(2)]: 2, [imdbId(3)]: 1 } }) });
      await session.page.click("#show-winner");
      await session.page.waitForSelector("#winner-modal:not([hidden])");
      return session;
    },
  },
  {
    name: "open clear-all modal",
    async open(viewport) {
      movieFixtures(4);
      const session = await board(viewport, { storage: savedSession(4) });
      await session.page.click("#clear-all");
      await session.page.waitForSelector("#clear-modal:not([hidden])");
      return session;
    },
  },
  {
    name: "visible toast",
    async open(viewport) {
      const session = await board(viewport);
      await session.page.fill("#imdb-input", "not an imdb link");
      await session.page.press("#imdb-input", "Enter");
      await session.page.waitForSelector("#toast-region .toast");
      return session;
    },
  },
  {
    name: "details page loaded",
    async open(viewport) {
      movieFixtures(1);
      const session = await openSession({ viewport });
      await session.page.goto(`${sites().keyed}movie/?id=${imdbId(1)}`);
      await settle(session.page);
      await session.page.waitForSelector("#tmdb-body .details__cast");
      return session;
    },
  },
  {
    name: "details page failed",
    async open(viewport) {
      world.tmdb.set(imdbId(1), { status: 500 });
      world.imdb.set(imdbId(1), { status: 500 });
      const session = await openSession({ viewport });
      await session.page.goto(`${sites().keyed}movie/?id=${imdbId(1)}`);
      await settle(session.page);
      await session.page.waitForSelector("#imdb-body .details__status");
      return session;
    },
  },
];
