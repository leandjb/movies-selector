import { createBoard, MAX_CARDS } from "../lib/board";
import { config } from "../lib/config";
import { imdbTitleUrl, isImdbId, parseTmdbParam, TMDB_KEYLESS_MESSAGE } from "../lib/links";
import { createResolver } from "../lib/metadata/resolve";
import type { TmdbDetails, TmdbSummary } from "../lib/metadata/tmdb";
import { tmdbPageUrl } from "../lib/metadata/tmdb";
import type { Details } from "../lib/types";
import { byId, el, safeStorage, type Win } from "./dom";
import { WatchRegionService } from "../lib/watch-region";
import { WatchProviderService } from "../lib/watch-provider";
import { WatchPanelController } from "./watch-panel-controller";
import { RequestCoordinator } from "../lib/request-coordinator";

export interface DetailsPageOptions {
  window?: Win;
  fetch?: typeof fetch;
  tmdbKey?: string;
}

export interface DetailsPageController {
  /** Resolves once both sources have answered and any pending add has finished. */
  idle(): Promise<void>;
}

const PLACEHOLDER = "—";

export function formatRuntime(minutes: number | null, perEpisode: boolean): string | null {
  if (!minutes || minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const text = h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ""}` : `${m}m`;
  return perEpisode ? `${text} per episode` : text;
}

const heading = (title: string | null, year: number | null) => `${title ?? PLACEHOLDER} (${year ?? PLACEHOLDER})`;

export function mountDetailsPage(options: DetailsPageOptions = {}): DetailsPageController {
  const win = options.window ?? (globalThis.window as Win);
  const doc = win.document;
  const storage = safeStorage(win);
  const coordinator = new RequestCoordinator({
    fetch: options.fetch,
  });

  const errorEl = byId(doc, "details-error");
  const sections = byId(doc, "details-sections");
  const tmdbBody = byId(doc, "tmdb-body");
  const imdbBody = byId(doc, "imdb-body");
  const addBtn = byId<HTMLButtonElement>(doc, "details-add");
  const boardNote = byId(doc, "details-board-note");

  const params = new URLSearchParams(win.location.search);
  const idParam = params.get("id");
  const tmdbRef = parseTmdbParam(params.get("tmdb"));

  function showError(message: string): void {
    errorEl.textContent = message;
    errorEl.hidden = false;
    sections.hidden = true;
    byId(doc, "details-board").hidden = true;
  }

  // The `id` parameter wins; a valid `tmdb` reference is the second address form.
  if (!isImdbId(idParam) && !tmdbRef) {
    showError("That link does not contain a valid IMDb title id (tt followed by 7 to 10 digits).");
    return { idle: async () => undefined };
  }
  const resolver = createResolver({
    fetch: options.fetch,
    tmdbKey: options.tmdbKey ?? config.tmdbKey,
    coordinator,
  });
  if (!isImdbId(idParam) && !resolver.tmdbEnabled) {
    showError(`${TMDB_KEYLESS_MESSAGE} Open the title by its IMDb id instead.`);
    return { idle: async () => undefined };
  }
  sections.hidden = false;
  const board = createBoard(storage);
  board.load();

  /** Loads both sections for a known IMDb id and wires the add control. */
  function load(id: string): DetailsPageController {
    const regionService = new WatchRegionService({
      tmdbKey: resolver.tmdbEnabled ? (options.tmdbKey ?? config.tmdbKey) : "",
      navigator: win.navigator,
      storage,
      coordinator,
    });
    const providerService = new WatchProviderService({
      tmdbKey: resolver.tmdbEnabled ? (options.tmdbKey ?? config.tmdbKey) : "",
      coordinator,
    });
    const watchPanel = new WatchPanelController({
      window: win,
      document: doc,
      tmdbKey: resolver.tmdbEnabled ? (options.tmdbKey ?? config.tmdbKey) : "",
      regionService,
      providerService,
      storage,
      coordinator,
    });
    const link = (href: string, text: string, className = "details__action"): HTMLAnchorElement => {
      const a = el(doc, "a", className, text);
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      return a;
    };
    const image = (className: string, src: string, alt: string): HTMLImageElement => {
      const img = el(doc, "img", className);
      img.src = src;
      img.alt = alt;
      img.loading = "lazy";
      return img;
    };
    const status = (message: string) => el(doc, "p", "details__status", message);

    /* ---- TMDB section ---- */
    function renderTmdb(summary: TmdbSummary, full: TmdbDetails | null): void {
      const body = el(doc, "div");
      if (full?.backdropUrl) body.append(image("details__backdrop", full.backdropUrl, ""));

      const layout = el(doc, "div", "details__layout");
      const poster = full?.posterUrl ?? summary.posterUrl;
      if (poster) layout.append(image("details__poster", poster, `${summary.title ?? "Movie"} poster`));

      const text = el(doc, "div");
      text.append(el(doc, "h3", "details__heading", heading(summary.title, summary.year)));

      const facts = el(doc, "div", "details__facts");
      if (summary.rating !== null) {
        const score = el(doc, "span", "badge badge--score details__score");
        score.append(el(doc, "span", "sr-only", "TMDB score "), doc.createTextNode(summary.rating.toFixed(1)));
        facts.append(score);
      }
      const runtime = full ? formatRuntime(full.runtimeMinutes, summary.mediaType === "tv") : null;
      if (runtime) facts.append(el(doc, "span", "badge", runtime));
      if (full && full.genres.length > 0) facts.append(el(doc, "span", "badge", full.genres.join(", ")));
      if (facts.childElementCount > 0) text.append(facts);

      if (full?.overview) text.append(el(doc, "p", "details__overview", full.overview));
      if (full && full.cast.length > 0) {
        text.append(el(doc, "h4", "details__heading", "Cast"));
        const list = el(doc, "ul", "details__cast");
        for (const member of full.cast) {
          list.append(el(doc, "li", undefined, member.character ? `${member.name} as ${member.character}` : member.name));
        }
        text.append(list);
      }

      const links = el(doc, "div", "details__links");
      if (full?.trailerUrl) links.append(link(full.trailerUrl, "Watch trailer"));
      links.append(link(tmdbPageUrl(summary.mediaType, summary.tmdbId), "Open on TMDB"));
      text.append(links);

      layout.append(text);
      body.append(layout);
      tmdbBody.replaceChildren(body);
    }

    const tmdbDone = (async (): Promise<TmdbSummary | null> => {
      try {
        const summary = await resolver.resolveTmdb(id);
        let full: TmdbDetails | null = null;
        try {
          full = await resolver.fetchTmdbDetails(summary.mediaType, summary.tmdbId);
        } catch {
          /* keep the facts the lookup already gave us */
        }
        renderTmdb(summary, full);
        await watchPanel.loadTitle(summary.mediaType, summary.tmdbId);
        return summary;
      } catch {
        tmdbBody.replaceChildren(status("Not available on TMDB."));
        return null;
      }
    })();

    /* ---- IMDb section ---- */
    const imdbDone = (async (): Promise<Details | null> => {
      const body = el(doc, "div");
      const layout = el(doc, "div", "details__layout");
      let details: Details | null = null;
      try {
        details = await resolver.fetchImdb(id);
      } catch {
        /* placeholders below */
      }
      if (details?.posterUrl) layout.append(image("details__poster", details.posterUrl, `${details.title ?? "Movie"} poster`));
      const text = el(doc, "div");
      text.append(el(doc, "h3", "details__heading", heading(details?.title ?? null, details?.year ?? null)));
      if (!details) text.append(status("IMDb data is not available right now."));
      const links = el(doc, "div", "details__links");
      links.append(link(imdbTitleUrl(id), "Open on IMDb"));
      text.append(links);
      layout.append(text);
      body.append(layout);
      imdbBody.replaceChildren(body);
      return details;
    })();

    /* ---- board membership ---- */
    function renderMembership(): void {
      if (board.hasId(id)) {
        addBtn.textContent = "On your board";
        addBtn.disabled = true;
        boardNote.textContent = "";
      } else if (board.isFull()) {
        addBtn.textContent = "Add to board";
        addBtn.disabled = true;
        boardNote.textContent = `Your board is full (${MAX_CARDS} / ${MAX_CARDS}).`;
      } else {
        addBtn.textContent = "Add to board";
        addBtn.disabled = false;
        boardNote.textContent = "";
      }
    }
    renderMembership();

    let adding: Promise<void> | null = null;
    addBtn.addEventListener("click", () => {
      if (addBtn.disabled || adding) return;
      board.addFromText(imdbTitleUrl(id));
      renderMembership();
      // The card is hydrated from whichever source answered; the board page retries it if neither did.
      adding = Promise.all([tmdbDone, imdbDone]).then(([tmdb, imdb]) => {
        board.hydrate(id, tmdb ?? imdb);
      });
    });

    return {
      async idle() {
        await Promise.all([tmdbDone, imdbDone]);
        await adding;
      },
    };
  }

  if (isImdbId(idParam)) return load(idParam);

  // A TMDB reference first resolves to its IMDb id (one request), then continues as for `?id=`.
  let loaded: DetailsPageController | null = null;
  const resolved = resolver.resolveImdbId(tmdbRef!.type, tmdbRef!.id).then(
    (imdbId) => {
      if (imdbId === null) showError("That TMDB title has no IMDb id, so it can't be shown here.");
      else loaded = load(imdbId);
    },
    () => showError("Could not resolve that TMDB link — try again later."),
  );
  return {
    async idle() {
      await resolved;
      await loaded?.idle();
    },
  };
}
