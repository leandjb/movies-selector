import { chromium, type Browser, type BrowserContext, type Page, type Route } from "playwright";
import { inject } from "vitest";
import { imdbId, prequelFixtures, respond, world } from "../support/world";
import { PREQUEL_SEED_MARKER } from "../../src/lib/seed";

export const DESKTOP = { width: 1280, height: 800 } as const;
export const MOBILE = { width: 390, height: 844 } as const;
export const VIEWPORTS = { desktop: DESKTOP, mobile: MOBILE } as const;
export type ViewportName = keyof typeof VIEWPORTS;
export const GEOMETRY_VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1512, height: 982 },
  { width: 1680, height: 1050 },
  { width: 1920, height: 1080 },
  { width: 1920, height: 1200 },
  { width: 2560, height: 1080 },
  { width: 2560, height: 1440 },
  { width: 2560, height: 1600 },
  { width: 2880, height: 1800 },
  { width: 3440, height: 1440 },
  { width: 3840, height: 2160 },
] as const;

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
  deviceScaleFactor?: number;
  storage?: Record<string, string>;
  seed?: boolean;
  reducedMotion?: "reduce" | "no-preference";
  hasTouch?: boolean;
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
  const storage = { ...(setup.storage ?? {}) };
  if (setup.seed) {
    delete storage["shortlistBoard.v1"];
    delete storage["shortlistSeed.v1"];
  } else if (storage["shortlistSeed.v1"] === undefined) {
    storage["shortlistSeed.v1"] = PREQUEL_SEED_MARKER;
  }
  const context = await (await launch()).newContext({
    viewport: VIEWPORTS[setup.viewport ?? "desktop"],
    deviceScaleFactor: setup.deviceScaleFactor,
    reducedMotion: setup.reducedMotion ?? "no-preference",
    hasTouch: setup.hasTouch ?? false,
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
  if (Object.keys(storage).length > 0) {
    await page.addInitScript((entries: Record<string, string>) => {
      for (const [k, v] of Object.entries(entries)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    }, storage);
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
    name: "seeded first visit",
    open: (viewport) => {
      prequelFixtures();
      return board(viewport, { seed: true });
    },
  },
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
      await session.page.waitForSelector(`[data-id="${imdbId(4)}"] .menu__title:has-text("Unavailable")`, { state: "attached" });
      await session.page.evaluate(() => document.fonts.ready);
      return session;
    },
  },
  {
    name: "open winner modal",
    async open(viewport) {
      movieFixtures(4);
      const session = await board(viewport, { storage: savedSession(4, { budget: 6, votes: { [imdbId(1)]: 3, [imdbId(2)]: 2, [imdbId(3)]: 1 } }) });
      await session.page.evaluate(() => (document.getElementById("show-winner") as HTMLButtonElement).click());
      await session.page.waitForSelector("#winner-modal:not([hidden])");
      return session;
    },
  },
  {
    name: "open add modal",
    async open(viewport) {
      movieFixtures(4);
      const session = await board(viewport, { storage: savedSession(4) });
      await session.page.evaluate(() => (document.getElementById("add-movies") as HTMLButtonElement).click());
      await session.page.waitForSelector("#add-modal:not([hidden])");
      return session;
    },
  },
  {
    name: "title search results",
    async open(viewport) {
      const candidate = { tmdbId: 949, mediaType: "movie" as const, title: "Heat", year: 1995, rating: 8.7 };
      world.search.set("Heat", [candidate]);
      const session = await board(viewport);
      await session.page.evaluate(() => (document.getElementById("add-movies") as HTMLButtonElement).click());
      await session.page.evaluate(() => (document.getElementById("add-method-search") as HTMLButtonElement).click());
      await session.page.fill("#title-search-input", "Heat");
      await session.page.press("#title-search-input", "Enter");
      await session.page.waitForSelector(".title-search__result");
      return session;
    },
  },
  {
    name: "title search loading",
    async open(viewport) {
      const session = await openSession({ viewport, hold: ["search/multi"] });
      await session.page.goto(sites().keyed);
      await settle(session.page);
      await session.page.evaluate(() => (document.getElementById("add-movies") as HTMLButtonElement).click());
      await session.page.evaluate(() => (document.getElementById("add-method-search") as HTMLButtonElement).click());
      await session.page.fill("#title-search-input", "Heat");
      await session.page.press("#title-search-input", "Enter");
      await session.page.waitForFunction(() => document.getElementById("title-search-status")?.textContent === "Searching…");
      return session;
    },
  },
  {
    name: "title search error",
    async open(viewport) {
      world.search.set("Heat", { status: 500 });
      const session = await board(viewport);
      await session.page.evaluate(() => (document.getElementById("add-movies") as HTMLButtonElement).click());
      await session.page.evaluate(() => (document.getElementById("add-method-search") as HTMLButtonElement).click());
      await session.page.fill("#title-search-input", "Heat");
      await session.page.press("#title-search-input", "Enter");
      await session.page.waitForFunction(() => document.getElementById("title-search-status")?.textContent === "Search did not load. Try again.");
      return session;
    },
  },
  {
    name: "title search duplicate",
    async open(viewport) {
      const candidate = { tmdbId: 949, mediaType: "movie" as const, title: "Heat", year: 1995, rating: 8.7 };
      world.search.set("Heat", [candidate]);
      world.tmdb.set("tt0113277", candidate);
      const duplicate = [{
        id: "tt0113277",
        title: "Heat",
        year: 1995,
        rating: 8.7,
        posterUrl: null,
        status: "ready",
        source: "tmdb",
        tmdbId: 949,
        mediaType: "movie",
      }];
      const session = await board(viewport, { storage: { "shortlistBoard.v1": JSON.stringify(duplicate) } });
      await session.page.evaluate(() => (document.getElementById("add-movies") as HTMLButtonElement).click());
      await session.page.evaluate(() => (document.getElementById("add-method-search") as HTMLButtonElement).click());
      await session.page.fill("#title-search-input", "Heat");
      await session.page.press("#title-search-input", "Enter");
      await session.page.waitForSelector(".title-search__result");
      await session.page.locator(".title-search__result").press("Enter");
      await session.page.waitForFunction(() => document.getElementById("title-search-status")?.textContent === "That title is already on the board.");
      return session;
    },
  },
  {
    name: "title search keyless",
    async open(viewport) {
      const session = await openSession({ viewport });
      await session.page.goto(sites().keyless);
      await settle(session.page);
      await session.page.evaluate(() => (document.getElementById("add-movies") as HTMLButtonElement).click());
      await session.page.evaluate(() => (document.getElementById("add-method-search") as HTMLButtonElement).click());
      await session.page.fill("#title-search-input", "Heat");
      await session.page.press("#title-search-input", "Enter");
      await session.page.waitForFunction(() => document.getElementById("title-search-status")?.textContent?.includes("Title search is unavailable"));
      return session;
    },
  },
  {
    name: "visible toast",
    async open(viewport) {
      const session = await board(viewport);
      await session.page.evaluate(() => (document.getElementById("add-movies") as HTMLButtonElement).click());
      await session.page.evaluate(() => (document.getElementById("add-method-advanced") as HTMLButtonElement).click());
      await session.page.evaluate(() => (document.getElementById("add-route-link") as HTMLButtonElement).click());
      await session.page.fill("#imdb-input", "not an imdb link");
      await session.page.press("#imdb-input", "Enter");
      await session.page.waitForSelector("#toast-region .toast");
      return session;
    },
  },
  {
    name: "details panel loaded",
    async open(viewport) {
      movieFixtures(1);
      const session = await board(viewport, { storage: savedSession(1) });
      await session.page.locator(`[data-id="${imdbId(1)}"]`).press("Enter");
      await session.page.waitForSelector("#details-panel:not([hidden])");
      await session.page.click("#details-tab-about");
      await session.page.waitForSelector("#details-about-content");
      return session;
    },
  },
  {
    name: "details panel failed",
    async open(viewport) {
      world.tmdb.set(imdbId(1), { status: 500 });
      world.imdb.set(imdbId(1), { status: 500 });
      const session = await board(viewport, { storage: savedSession(1) });
      await session.page.locator(`[data-id="${imdbId(1)}"]`).press("Enter");
      await session.page.waitForSelector("#details-panel:not([hidden])");
      await session.page.click("#details-tab-about");
      return session;
    },
  },
];
