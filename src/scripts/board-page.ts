import { createBoard, MAX_CARDS, type AddSummary } from "../lib/board";
import { config } from "../lib/config";
import { classifyGistRef, fetchGistText, GistError, type GistErrorCode } from "../lib/gist";
import { listUserGists, paginateGistSummaries, type GistSummary } from "../lib/gists-list";
import { createResolver } from "../lib/metadata/resolve";
import { assertDirectInput, isImdbId, parseTitleRefs, parseTmdbParam, TMDB_KEYLESS_MESSAGE, type TmdbRef } from "../lib/links";
import { createQueue } from "../lib/queue";
import { limits } from "../lib/limits";
import { LimitError } from "../lib/limits";
import { BoardSearchBridge } from "../lib/board-search";
import { TmdbTitleSearchService } from "../lib/metadata/title-search";
import type { TmdbTitleCandidate } from "../lib/metadata/tmdb";
import type { TmdbDetails } from "../lib/metadata/tmdb";
import { loadGistUser, loadVotesWithMigration, saveGistUser, saveVotes } from "../lib/storage";
import { view } from "../lib/topbar";
import type { Details, Movie } from "../lib/types";
import {
  addVote,
  allocatedTo,
  pruneOrphans,
  remaining,
  removeVote,
  setBudget,
  stripUnvotable,
  totalAllocated,
  trimExcess,
} from "../lib/votes";
import { tallyResults } from "../lib/winner";
import { createCard, fillCard } from "./cards";
import { byId, el, replaceContent, safeStorage, type Win } from "./dom";
import { createModal } from "./modal";
import { mountToasts } from "./toasts";
import { CarouselController } from "./carousel";
import { CommandRailController } from "./command-rail";
import { BoardDialogController } from "./board-dialog";
import { TitleSearchController } from "./title-search-controller";
import { DetailsPanelController } from "./details-panel-controller";
import { EngineFallbacks } from "./engine-fallbacks";
import { WatchPanelController } from "./watch-panel-controller";
import { WatchRegionService } from "../lib/watch-region";
import { SpatialFocusController } from "./spatial-focus";
import { WatchProviderService } from "../lib/watch-provider";
import { RequestCoordinator } from "../lib/request-coordinator";
import { normalizeRemoteKey } from "./remote-key";
import { FocusRecoveryController } from "./focus-recovery";
import { LayoutModeController } from "./layout-mode-controller";
import { CardFlipController } from "./card-flip-controller";
import { WinnerResultsController } from "./winner-results-controller";

export interface BoardPageOptions {
  window?: Win;
  fetch?: typeof fetch;
  tmdbKey?: string;
  baseUrl?: string;
  queue?: { concurrency?: number; gap?: number; jitter?: number };
  toastDuration?: number;
}

export interface BoardPageController {
  /** Resolves once every queued lookup, import, and background enrichment has settled. */
  idle(): Promise<void>;
}

type Job = { kind: "hydrate" | "enrich"; id: string } | { kind: "resolve"; ref: TmdbRef };

/** What a queue job yields: card details, or (for `resolve`) the IMDb id of a TMDB title. */
type JobResult = Details | string | null;

/** What happened to the links of one add, beyond the board's own summary. */
interface AddOutcome {
  summary: AddSummary;
  /** TMDB links rejected up front because the build has no key. */
  keyless: number;
  /** TMDB titles that exist but hold no IMDb id. */
  noImdb: number;
  /** TMDB links whose lookup failed (error status, timeout, no such title). */
  failed: number;
}

const MESSAGES = {
  invalid: "That doesn't look like a valid IMDb or TMDB title link.",
  keyless: `${TMDB_KEYLESS_MESSAGE} Paste an IMDb link instead.`,
  noImdb: "That TMDB title has no IMDb id, so it can't be added.",
  failed: "Could not resolve that TMDB link — try again later.",
  resolving: "Resolving TMDB links…",
} as const;

const GIST_ERRORS: Partial<Record<GistErrorCode, string>> = {
  "bad-ref": "That doesn't look like a gist URL or ID.",
  network: "Could not reach GitHub — check the connection and try again.",
  "not-found": "That gist doesn't exist (or is private).",
  "rate-limited": "GitHub rate limit reached — try again in a few minutes.",
  "no-text-file": "That gist has no .txt file to import.",
};

const GIST_LIST_ERRORS: Partial<Record<GistErrorCode, string>> = {
  "bad-user": "That doesn't look like a valid GitHub username.",
  network: "Could not reach GitHub — check the connection and try again.",
  "rate-limited": "GitHub rate limit reached — try again in a few minutes.",
  "no-importable-gist": "That user has no gist with a .txt file to import.",
};

const ADDER_PLACEHOLDER = "Paste an IMDb or TMDB link, e.g. https://www.imdb.com/title/tt0118881/";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function summaryText(summary: AddSummary): string {
  const parts: string[] = [];
  if (summary.addedIds.length > 0) parts.push(`Added ${plural(summary.addedIds.length, "movie", "movies")}`);
  if (summary.duplicates > 0) parts.push(plural(summary.duplicates, "duplicate", "duplicates"));
  if (summary.invalid > 0) parts.push(`${summary.invalid} invalid`);
  if (summary.skipped > 0) parts.push(`${summary.skipped} skipped (board full)`);
  return parts.join(" · ");
}

export function mountBoardPage(options: BoardPageOptions = {}): BoardPageController {
  const win = options.window ?? (globalThis.window as Win);
  const doc = win.document;
  new EngineFallbacks(doc).detect();
  const baseUrl = options.baseUrl ?? import.meta.env.BASE_URL;
  const storage = safeStorage(win);

  const coordinator = new RequestCoordinator({
    fetch: options.fetch,
    gapMs: options.queue?.gap,
    jitterMs: options.queue?.jitter,
  });
  const resolver = createResolver({
    fetch: options.fetch,
    tmdbKey: options.tmdbKey ?? config.tmdbKey,
    coordinator,
  });
  const queue = createQueue<Job, JobResult>({
    worker: (job) => {
      if (job.kind === "resolve") return resolver.resolveImdbId(job.ref.type, job.ref.id);
      return job.kind === "enrich" ? resolver.resolveTmdb(job.id) : resolver.resolve(job.id);
    },
    concurrency: options.queue?.concurrency ?? limits.MAX_CONCURRENCY,
    gap: options.queue?.gap,
    jitter: options.queue?.jitter,
  });

  const board = createBoard(storage);
  board.load();
  const titleSearch = new TmdbTitleSearchService({
    resolver,
    coordinator,
    language: win.navigator.language,
  });
  const titleSearchController = new TitleSearchController({ service: titleSearch });
  const boardSearch = new BoardSearchBridge({ board, resolver, coordinator });
  const normalizedVotes = loadVotesWithMigration(storage);
  const votes = normalizedVotes.state;

  // Restored state is reconciled before the first paint: orphans, unvotable movies, and an over-budget total.
  const reconciled = [pruneOrphans(votes, board.movies), stripUnvotable(votes, board.movies).length > 0];
  const before = totalAllocated(votes);
  trimExcess(votes, board.movies);
  if (normalizedVotes.migration !== null || reconciled.some(Boolean) || totalAllocated(votes) !== before) saveVotes(storage, votes);

  /* ---- elements ---- */
  const grid = byId<HTMLDivElement>(doc, "movie-grid");
  const carouselRoot = byId(doc, "movie-carousel");
  const boardWorkspace = byId(doc, "board-workspace");
  const detailsPanel = byId(doc, "details-panel");
  const detailsClose = byId<HTMLButtonElement>(doc, "details-close");
  const detailsRemove = byId<HTMLButtonElement>(doc, "details-remove");
  const detailsRemoveZone = byId(doc, "details-remove-zone");
  const detailsLegacyContext = byId(doc, "details-legacy-context");
  const detailsLegacyAdd = byId<HTMLButtonElement>(doc, "details-legacy-add");
  const budgetValue = byId(doc, "budget-value");
  const showWinnerBtn = byId<HTMLButtonElement>(doc, "show-winner");
  const adderForm = byId<HTMLFormElement>(doc, "adder-form");
  const adderInput = byId<HTMLInputElement>(doc, "imdb-input");
  const adderAdd = byId<HTMLButtonElement>(doc, "adder-add");
  const titleSearchForm = byId<HTMLFormElement>(doc, "title-search-form");
  const titleSearchInput = byId<HTMLInputElement>(doc, "title-search-input");
  const titleSearchSubmit = byId<HTMLButtonElement>(doc, "title-search-submit");
  const titleSearchStatus = byId(doc, "title-search-status");
  const titleSearchResults = byId(doc, "title-search-results");
  const gistInput = byId<HTMLInputElement>(doc, "gist-input");
  const gistImportBtn = byId<HTMLButtonElement>(doc, "gist-import");
  const gistStatus = byId(doc, "gist-status");
  const gistUsernameInput = byId<HTMLInputElement>(doc, "gist-username-input");
  const gistUsernameImport = byId<HTMLButtonElement>(doc, "gist-username-import");
  const gistUsernameStatus = byId(doc, "gist-username-status");
  const gistPicklist = byId(doc, "gist-picklist");
  const countChip = byId(doc, "board-count-chip");
  const readinessLive = byId(doc, "readiness-live");
  const clearAllBtn = byId<HTMLButtonElement>(doc, "clear-all");
  const addMoviesBtn = byId<HTMLButtonElement>(doc, "add-movies");

  const spatialShell = new SpatialFocusController({
    window: win as unknown as Window,
    document: doc,
    zones: [],
  });
  new FocusRecoveryController({ document: doc });

  const toasts = mountToasts(doc, byId(doc, "toast-region"), options.toastDuration);
  const say = (message: string, error = false) => toasts.show(message, { type: error ? "error" : "info" });
  let selectedId: string | null = null;
  let detailsGeneration = 0;
  let detailsOpenId: string | null = null;
  let legacyMovieId: string | null = null;
  let cardFlipController: CardFlipController | null = null;
  let commandRailController: CommandRailController;
  const carouselController = new CarouselController({
    window: win,
    document: doc,
    root: carouselRoot,
    ids: board.list().map((movie) => movie.id),
    onSelectionChange: (id) => {
      if (!id) {
        selectedId = null;
        return;
      }
      selectedId = id;
      const movie = board.list().find((candidate) => candidate.id === id) ?? null;
      commandRailController?.bind({
        movie,
        votes: allocatedTo(votes, id),
        canAddVote: remaining(votes) > 0,
        canClear: board.count() > 0,
        canAdd: !board.isFull(),
      });
      syncSpatialShell();
    },
  });
  commandRailController = new CommandRailController({
    document: doc,
    window: win,
    root: byId(doc, "command-rail"),
    onDetails: (id) => {
      const card = cardFor(id);
      if (doc.documentElement.dataset.layout === "feed" && card) {
        cardFlipController?.activate(card);
      } else {
        openDetails(id);
      }
    },
    onDecrement: (id) => vote(id, "dec"),
    onIncrement: (id) => vote(id, "inc"),
    onRemove: (id) => removeMovie(id),
    onClear: () => openClearDialog(),
    onAdd: () => openAddDialog(),
  });
  const detailsPanelController = new DetailsPanelController({
    document: doc,
    window: win,
    panel: detailsPanel,
    closeButtonId: "details-close",
    onClose: () => {
      boardWorkspace.removeAttribute("data-details-open");
      carouselController.setDetailsOpen(false);
      carouselController.reflow();
      watchPanelController.cancel();
      cardFlipController?.flipBack(false);
    },
  });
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
  const watchPanelController = new WatchPanelController({
    window: win,
    document: doc,
    tmdbKey: resolver.tmdbEnabled ? (options.tmdbKey ?? config.tmdbKey) : "",
    regionService,
    providerService,
    storage,
    coordinator,
  });
  cardFlipController = new CardFlipController({
    window: win,
    document: doc,
    feed: grid,
    panel: detailsPanel,
    details: {
      open: (origin) => {
        const id = origin.dataset.id;
        if (id) openDetails(id);
      },
      close: () => closeDetails(),
    },
    selectCard: (id) => {
      selectedId = id;
      carouselController.select(id);
      render();
      cardFor(id)?.focus();
    },
  });
  if (normalizedVotes.migration === "legacy") {
    say("Voters reset to 16 and extra votes were removed.");
  }

  /* ---- async bookkeeping (lets tests and callers await a quiet page) ---- */
  const pending = new Set<Promise<unknown>>();
  const track = <T>(promise: Promise<T>): Promise<T> => {
    pending.add(promise);
    void promise.finally(() => pending.delete(promise)).catch(() => undefined);
    return promise;
  };

  /** Number of adds currently waiting on TMDB; keeps the submit button disabled. */
  let resolving = 0;

  /* ---- rendering ---- */
  const cardFor = (id: string): HTMLElement | undefined =>
    [...grid.children].find((li): li is HTMLElement => (li as HTMLElement).dataset?.id === id);

  const maxAllocated = (): number => Math.max(1, ...board.movies.map((m) => allocatedTo(votes, m.id)));

  function cardContext(movie: Movie, rank: number) {
    return {
      rank,
      boardSize: board.count(),
      share: allocatedTo(votes, movie.id) / maxAllocated(),
      votes: allocatedTo(votes, movie.id),
      canAddVote: remaining(votes) > 0,
      baseUrl,
    };
  }

  function renderTopbar(): void {
    const model = view({ budget: votes.budget, allocated: totalAllocated(votes), count: board.count(), limit: MAX_CARDS });
    countChip.textContent = model.chip;
    showWinnerBtn.dataset.state = model.readiness.state;
    showWinnerBtn.textContent = model.readiness.label;
    readinessLive.textContent = model.readiness.state === "complete"
      ? "Show winner is ready"
      : model.readiness.label;
    showWinnerBtn.disabled = model.readiness.state !== "complete" || board.count() === 0;
    showWinnerBtn.setAttribute("aria-label", model.readiness.ariaLabel);

  }

  function renderEmptyState(): HTMLElement {
    const empty = el(doc, "div", "menu__empty");
    empty.append(
      el(doc, "h3", undefined, "Your shortlist is empty"),
      el(doc, "p", undefined, "Paste an IMDb link above or import a gist to build tonight's feature."),
    );
    return empty;
  }

  function syncSpatialShell(): void {
    const topItems = [
      ...((doc.documentElement.dataset.layout === "feed" && !clearAllBtn.disabled)
        ? [clearAllBtn]
        : []),
      byId<HTMLButtonElement>(doc, "budget-minus"),
      byId<HTMLButtonElement>(doc, "budget-plus"),
      ...(!showWinnerBtn.disabled ? [showWinnerBtn] : []),
    ];
    const cardItems = [...grid.querySelectorAll<HTMLElement>(".menu__card")];
    const railItems = [...byId(doc, "command-rail").querySelectorAll<HTMLElement>("button:not([disabled])")]
      .filter((button) => !button.hidden);
    spatialShell.setZones([
      { name: "top", items: topItems },
      { name: "cards", items: cardItems },
      { name: "rail", items: railItems },
    ]);
  }

  /** Reconciles the grid by movie id: existing cards update in place (keeping focus), new ones are created. */
  function render(): void {
    const movies = board.list();
    if (movies.length === 0) {
      grid.removeAttribute("role");
      grid.removeAttribute("aria-label");
      if (!grid.querySelector(".menu__empty")) replaceContent(grid, renderEmptyState());
    } else {
      grid.setAttribute("role", "listbox");
      grid.setAttribute("aria-label", "Movie shortlist");
      grid.querySelector(".menu__empty")?.remove();
      const wanted = new Set(movies.map((m) => m.id));
      for (const li of [...grid.children] as HTMLElement[]) if (!wanted.has(li.dataset.id ?? "")) li.remove();
      movies.forEach((movie, index) => {
        const ctx = cardContext(movie, index + 1);
        let li = cardFor(movie.id);
        if (li) fillCard(doc, li, movie, ctx);
        else li = createCard(doc, movie, ctx);
        if (grid.children[index] !== li) grid.insertBefore(li, grid.children[index] ?? null);
      });
    }

    const ids = movies.map((movie) => movie.id);
    carouselController.setItems(ids, selectedId);
    if (!selectedId || !ids.includes(selectedId)) selectedId = ids[0] ?? null;
    for (const li of [...grid.querySelectorAll<HTMLElement>(".menu__card")]) {
      const selected = li.dataset.id === selectedId;
      li.classList.toggle("menu__card--selected", selected);
      li.setAttribute("aria-selected", selected ? "true" : "false");
    }
    const selectedMovie = selectedId ? movies.find((movie) => movie.id === selectedId) ?? null : null;
    commandRailController.bind({
      movie: selectedMovie,
      votes: selectedId ? allocatedTo(votes, selectedId) : 0,
      canAddVote: remaining(votes) > 0,
      canClear: movies.length > 0,
      canAdd: !board.isFull(),
    });

    budgetValue.querySelector<HTMLElement>(".budget__value-text")!.textContent = String(votes.budget);

    const empty = movies.length === 0;
    clearAllBtn.disabled = empty;

    const full = board.isFull();
    addMoviesBtn.disabled = full;
    addMoviesBtn.setAttribute("aria-label", full ? "Add movies, board full" : "Add movies");
    addMoviesBtn.title = full ? "Board is full" : "Add movies";
    adderAdd.disabled = full || resolving > 0;
    adderInput.disabled = full;
    adderInput.placeholder = full ? "Board is full (9 / 9)" : ADDER_PLACEHOLDER;
    renderTopbar();
    syncSpatialShell();
  }

  /** After a vote re-render, keep keyboard focus on the control that was used, or on the card's remove control. */
  function restoreFocus(direction: "inc" | "dec"): void {
    const targetId = direction === "inc" ? "rail-vote-inc" : "rail-vote-dec";
    let target = byId<HTMLButtonElement>(doc, targetId);
    if (target.disabled) {
      const siblingId = direction === "inc" ? "rail-vote-dec" : "rail-vote-inc";
      const sibling = byId<HTMLButtonElement>(doc, siblingId);
      target = sibling.disabled ? byId<HTMLButtonElement>(doc, "rail-remove") : sibling;
    }
    target.focus();
  }

  /* ---- hydration ---- */
  function afterFailure(id: string): void {
    board.hydrate(id, null);
    // A failed card cannot be tallied, so any vote it holds goes back to the budget.
    if (stripUnvotable(votes, board.movies).length > 0) saveVotes(storage, votes);
    render();
  }

  function enqueueHydration(id: string): void {
    track(
      queue.enqueue({ kind: "hydrate", id }, id).then(
        (details) => {
          if (!board.hasId(id)) return;
          board.hydrate(id, details as Details);
          render();
        },
        () => {
          if (board.hasId(id)) afterFailure(id);
        },
      ),
    );
  }

  /** Legacy movies get a TMDB-only lookup. A miss or failure never touches status or votes. */
  function enqueueEnrichment(id: string): void {
    track(
      queue.enqueue({ kind: "enrich", id }, `enrich:${id}`).then(
        (details) => {
          if (board.enrich(id, details as Details)) render();
        },
        () => {
          board.enrich(id, null);
        },
      ),
    );
  }

  /* ---- add pipeline ---- */
  /** One TMDB link to an IMDb id: the id, `"none"` (TMDB holds none), or `"failed"`. */
  const resolveRef = (ref: TmdbRef): Promise<string> =>
    queue.enqueue({ kind: "resolve", ref }, `resolve:${ref.type}-${ref.id}`).then(
      (id) => (typeof id === "string" ? id : "none"),
      () => "failed",
    );

  /**
   * Adds every IMDb and TMDB link in `raw`, in order. IMDb-only text (and a keyless build) stays synchronous;
   * text with TMDB links waits for their IMDb ids, then adds everything at once.
   */
  function addLinks(raw: string): AddOutcome | Promise<AddOutcome> {
    const text = String(raw || "");
    const refs = parseTitleRefs(text);
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const unrecognized = Math.max(0, lines.length - refs.length);
    const tmdbRefs = refs.filter((r): r is TmdbRef => r.kind === "tmdb");

    if (tmdbRefs.length === 0) return { summary: board.addFromText(text), keyless: 0, noImdb: 0, failed: 0 };
    if (!resolver.tmdbEnabled) {
      const imdbIds = refs.flatMap((r) => (r.kind === "imdb" ? [r.id] : []));
      const summary = board.addIds(imdbIds, unrecognized + tmdbRefs.length);
      return { summary, keyless: tmdbRefs.length, noImdb: 0, failed: 0 };
    }

    resolving += 1;
    adderAdd.disabled = true;
    const progress = toasts.show(MESSAGES.resolving);
    return Promise.all(refs.map((r) => (r.kind === "imdb" ? r.id : resolveRef(r)))).then((results) => {
      resolving -= 1;
      toasts.dismiss(progress.id);
      const idsInOrder = results.filter((r) => r !== "none" && r !== "failed");
      const noImdb = results.filter((r) => r === "none").length;
      const failed = results.filter((r) => r === "failed").length;
      return { summary: board.addIds(idsInOrder, unrecognized + noImdb + failed), keyless: 0, noImdb, failed };
    });
  }

  /** Renders the board, reports the outcome, and hydrates what was added. */
  function finishAdd({ summary, keyless, noImdb, failed }: AddOutcome, announce: boolean): AddSummary {
    render();
    if (announce) {
      if (summary.addedIds.length > 0) say(summaryText(summary));
      else if (summary.duplicates > 0) say("That movie is already on the board.", true);
      else if (keyless > 0) say(MESSAGES.keyless, true);
      else if (noImdb > 0) say(MESSAGES.noImdb, true);
      else if (failed > 0) say(MESSAGES.failed, true);
      else if (summary.invalid > 0) say(MESSAGES.invalid, true);
      else if (summary.skipped > 0) say("Board is full (9 / 9).", true);
    }
    for (const id of summary.addedIds) enqueueHydration(id);
    return summary;
  }

  /** Synchronous for IMDb-only text, so the card appears at once; a promise when TMDB links must resolve first. */
  function handleAdd(
    raw: string,
    announce = true,
    directInput = true,
    isActive: () => boolean = () => true,
  ): AddSummary | Promise<AddSummary> {
    if (directInput) {
      try {
        assertDirectInput(raw);
      } catch (error) {
        if (error instanceof LimitError) {
          say(`Direct input exceeds ${error.limit.toLocaleString()} characters.`, true);
          return {
            addedIds: [],
            duplicates: 0,
            invalid: 0,
            skipped: 0,
            full: board.count() >= 9,
          };
        }
        throw error;
      }
    }
    const outcome = addLinks(raw);
    return outcome instanceof Promise
      ? outcome.then((o) => isActive()
        ? finishAdd(o, announce)
        : { addedIds: [], duplicates: 0, invalid: 0, skipped: 0, full: board.isFull() })
      : isActive()
        ? finishAdd(outcome, announce)
        : { addedIds: [], duplicates: 0, invalid: 0, skipped: 0, full: board.isFull() };
  }

  adderForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = adderInput.value.trim();
    if (!value) return;
    void track(Promise.resolve(handleAdd(value)).then((summary) => {
      if (summary.addedIds.length > 0 && addDialog.isOpen()) addDialog.close();
    }));
    adderInput.value = "";
  });

  function routeAddDialogCancellation(event: KeyboardEvent, key: ReturnType<typeof normalizeRemoteKey>): boolean {
    if (key !== "Escape" && key !== "Back") return false;
    event.preventDefault();
    event.stopPropagation();
    if (key === "Escape") addDialog.close();
    else addDialog.back();
    return true;
  }

  adderInput.addEventListener("keydown", (event) => {
    routeAddDialogCancellation(event, normalizeRemoteKey(event));
  });

  /* ---- gist import ---- */
  let gistGeneration = 0;

  function clearPicklist(): void {
    replaceContent(gistPicklist);
  }

  function renderPicklist(gists: GistSummary[]): void {
    clearPicklist();
    for (const g of paginateGistSummaries(gists, 0)) {
      const btn = el(doc, "button", "gist-picklist__item");
      btn.type = "button";
      btn.dataset.gistId = g.id;
      btn.append(el(doc, "span", "gist-picklist__title", g.title));
      const date = g.date ? new Date(g.date).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";
      if (date) btn.append(el(doc, "span", "gist-picklist__date", date));
      btn.addEventListener("click", () => void track(importGist(g.id, gistUsernameStatus, gistUsernameImport)));
      gistPicklist.append(btn);
    }
    gistUsernameStatus.textContent = `${paginateGistSummaries(gists, 0).length} importable gist${paginateGistSummaries(gists, 0).length === 1 ? "" : "s"} found.`;
    gistPicklist.querySelector<HTMLElement>(".gist-picklist__item")?.focus();
  }

  gistPicklist.addEventListener("keydown", (event) => {
    const key = normalizeRemoteKey(event);
    const items = [...gistPicklist.querySelectorAll<HTMLElement>(".gist-picklist__item")];
    const index = items.indexOf(doc.activeElement as HTMLElement);
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      const next = key === "ArrowDown" ? Math.min(items.length - 1, index + 1) : Math.max(0, index - 1);
      items[next]?.focus();
    } else {
      routeAddDialogCancellation(event, key);
    }
  });

  async function importGist(
    ref: string,
    status: HTMLElement = gistStatus,
    importButton: HTMLButtonElement = gistImportBtn,
  ): Promise<void> {
    const generation = ++gistGeneration;
    clearPicklist();
    importButton.disabled = true;
    status.textContent = "Loading gist…";
    try {
      const { name, content } = await fetchGistText(ref, options.fetch, coordinator);
      if (generation !== gistGeneration) return;
      const summary = await handleAdd(
        content,
        false,
        false,
        () => generation === gistGeneration,
      );
      if (generation !== gistGeneration) return;
      const message = `Imported ${name}: ${summaryText(summary) || "no IMDb or TMDB links found"}`;
      status.textContent = message;
      say(message);
      gistInput.value = "";
    } catch (err) {
      if (generation !== gistGeneration) return;
      const message = err instanceof LimitError
        ? `Gist text exceeds ${err.limit.toLocaleString()} bytes.`
        : (err instanceof GistError && GIST_ERRORS[err.code]) || "Could not import that gist.";
      status.textContent = message;
      say(message, true);
    } finally {
      if (generation === gistGeneration) importButton.disabled = false;
    }
  }

  async function discoverGists(username: string): Promise<void> {
    const generation = ++gistGeneration;
    gistUsernameImport.disabled = true;
    gistUsernameStatus.textContent = "Loading gists…";
    clearPicklist();
    try {
      const gists = await listUserGists(username, options.fetch, coordinator);
      if (generation !== gistGeneration) return;
      saveGistUser(storage, username);
      if (gists.length === 0) {
        gistUsernameStatus.textContent = "That user has no gist with a .txt file to import.";
      } else {
        renderPicklist(gists);
      }
    } catch (err) {
      if (generation !== gistGeneration) return;
      const message = (err instanceof GistError && GIST_LIST_ERRORS[err.code]) || "Could not fetch gists for that user.";
      gistUsernameStatus.textContent = message;
      say(message, true);
    } finally {
      if (generation === gistGeneration) gistUsernameImport.disabled = false;
    }
  }

  function handleGistImport(): Promise<void> {
    const ref = gistInput.value.trim();
    if (!ref) {
      gistStatus.textContent = "Paste a gist URL or ID first.";
      say("Paste a gist URL or ID first.", true);
      gistInput.focus();
      return Promise.resolve();
    }
    const kind = classifyGistRef(ref);
    if (kind !== "url" && kind !== "id") {
      const lower = ref.toLowerCase();
      const message = lower.startsWith("https://gist.github.com/") || lower.startsWith("http://gist.github.com/")
        ? GIST_ERRORS["bad-ref"]!
        : "Paste a Gist URL or ID.";
      gistStatus.textContent = message;
      say(message, true);
      gistInput.focus();
      return Promise.resolve();
    }
    return importGist(ref);
  }

  function handleGistUsernameImport(): Promise<void> {
    const username = gistUsernameInput.value.trim();
    if (!username) {
      gistUsernameStatus.textContent = "Enter a GitHub username.";
      gistUsernameInput.focus();
      return Promise.resolve();
    }
    return discoverGists(username);
  }

  gistImportBtn.addEventListener("click", () => void track(handleGistImport()));
  gistUsernameImport.addEventListener("click", () => void track(handleGistUsernameImport()));
  gistInput.addEventListener("keydown", (event) => {
    const key = normalizeRemoteKey(event);
    if (key === "Enter") {
      event.preventDefault();
      void track(handleGistImport());
    } else {
      routeAddDialogCancellation(event, key);
    }
  });
  gistUsernameInput.addEventListener("keydown", (event) => {
    const key = normalizeRemoteKey(event);
    if (key === "Enter") {
      event.preventDefault();
      void track(handleGistUsernameImport());
    } else {
      routeAddDialogCancellation(event, key);
    }
  });

  const savedUser = loadGistUser(storage);
  if (savedUser && !gistUsernameInput.value) {
    gistUsernameInput.value = savedUser;
  }

  /* ---- voting ---- */
  const movieOf = (id: string): Movie | undefined => board.get(id);

  function changeBudget(next: number): void {
    if (!setBudget(votes, next, board.movies)) return;
    saveVotes(storage, votes);
    render();
  }

  function vote(id: string, direction: "inc" | "dec"): void {
    const movie = movieOf(id);
    if (!movie) return;
    const changed = direction === "inc" ? addVote(votes, movie) : removeVote(votes, movie);
    if (!changed) return;
    saveVotes(storage, votes);
    render();
    restoreFocus(direction);
  }

  function removeMovie(id: string): void {
    if (!board.hasId(id)) return;
    const ordered = board.list();
    const index = ordered.findIndex((m) => m.id === id);
    const removingOpenDetails = detailsOpenId === id;
    board.remove(id);
    pruneOrphans(votes, board.movies);
    saveVotes(storage, votes);
    const next = ordered[index + 1] ?? ordered[index - 1] ?? null;
    selectedId = next?.id ?? null;
    render();
    if (removingOpenDetails) {
      if (doc.documentElement.dataset.layout === "feed") {
        closeDetails();
      } else if (next) {
        openDetails(next.id, false);
      } else {
        closeDetails();
      }
    }
    if (selectedId) cardFor(selectedId)?.focus();
    else addMoviesBtn.focus();
    say("Removed from the shortlist.");
  }

  function formatRuntime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return hours > 0 ? `${hours}h${remainder > 0 ? ` ${remainder}m` : ""}` : `${remainder}m`;
  }

  function setDetailsTitle(title: string): void {
    byId(doc, "details-panel-title").textContent = title;
    byId(doc, "details-panel-full-title").textContent = title;
  }

  function renderAboutTitle(content: HTMLElement, title: string): void {
    content.append(el(doc, "p", "details-panel__about-title", title));
  }

  function renderBasicAbout(title: string): void {
    const content = byId(doc, "details-about-content");
    replaceContent(content);
    renderAboutTitle(content, title);
    const state = el(doc, "p", "details-panel__brief", "Details are loading.");
    content.append(state);
  }

  function renderFullAbout(details: TmdbDetails, title: string): void {
    const content = byId(doc, "details-about-content");
    replaceContent(content);
    renderAboutTitle(content, title);
    const detailsBlock = el(doc, "section", "details-panel__details");
    const detailsHeading = el(doc, "h3", "details-panel__section-heading", "DETAILS");
    detailsBlock.append(detailsHeading);

    const chipRow = el(doc, "div", "details-panel__chips");
    if (details.runtimeMinutes !== null && details.runtimeMinutes > 0) {
      const runtime = el(doc, "span", "details-panel__duration-chip");
      runtime.id = "details-panel-runtime";
      runtime.textContent = formatRuntime(details.runtimeMinutes);
      chipRow.append(runtime);
    }
    for (const genre of details.genres) {
      if (!genre.trim()) continue;
      const chip = el(doc, "span", "details-panel__genre-chip");
      chip.textContent = genre;
      chipRow.append(chip);
    }
    if (chipRow.childElementCount > 0) detailsBlock.append(chipRow);

    if (detailsBlock.childElementCount > 1) content.append(detailsBlock);

    if (details.overview) {
      const story = el(doc, "section", "details-panel__story");
      story.append(el(doc, "h3", "details-panel__section-heading", "STORY"));
      const overview = el(doc, "p", "details-panel__overview");
      overview.id = "details-panel-overview";
      overview.textContent = details.overview;
      story.append(overview);
      content.append(story);
    }
    if (details.trailerUrl) {
      const trailer = el(doc, "a", "details-panel__trailer") as HTMLAnchorElement;
      trailer.id = "details-panel-trailer";
      trailer.href = details.trailerUrl;
      trailer.target = "_blank";
      trailer.rel = "noopener noreferrer";
      trailer.textContent = "Watch trailer";
      content.append(trailer);
    }
    if (content.childElementCount === 0) {
      content.append(el(doc, "p", "details-panel__brief", "No additional details are available."));
    }
  }

  function renderSourceAction(movie: Movie, details: TmdbDetails | null = null): void {
    const source = byId<HTMLAnchorElement>(doc, "details-panel-source");
    const tmdbId = details?.tmdbId ?? movie.tmdbId;
    const mediaType = details?.mediaType ?? movie.mediaType;
    if (tmdbId && mediaType) {
      source.hidden = false;
      source.href = details?.pageUrl ?? `https://www.themoviedb.org/${mediaType}/${tmdbId}`;
      source.textContent = "Open on TMDB";
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      return;
    }
    if (/^tt\d{7,10}$/.test(movie.id)) {
      source.hidden = false;
      source.href = `https://www.imdb.com/title/${encodeURIComponent(movie.id)}/`;
      source.textContent = "Open on IMDb";
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      return;
    }
    source.hidden = true;
    source.removeAttribute("href");
    source.textContent = "";
  }

  function openDetails(id: string, focusPanel = true): void {
    const movie = movieOf(id);
    if (!movie) return;
    if (!detailsPanel.hidden && detailsOpenId === id) {
      const origin = cardFor(id) ?? byId(doc, "rail-details");
      selectedId = id;
      boardWorkspace.setAttribute("data-details-open", "true");
      carouselController.setDetailsOpen(true);
      carouselController.reflow();
      detailsPanelController.updateOrigin(origin);
      if (focusPanel) detailsPanelController.focus();
      return;
    }
    detailsOpenId = id;
    legacyMovieId = null;
    detailsLegacyContext.hidden = true;
    const generation = ++detailsGeneration;
    const wasOpen = !detailsPanel.hidden;
    selectedId = id;
    render();
    boardWorkspace.setAttribute("data-details-open", "true");
    carouselController.setDetailsOpen(true);
    const title = movie.title || movie.id;
    setDetailsTitle(title);
    renderBasicAbout(title);
    renderSourceAction(movie);
    const origin = cardFor(id) ?? byId(doc, "rail-details");
    if (wasOpen) {
      detailsPanelController.updateOrigin(origin);
      if (focusPanel) detailsPanelController.focus();
    } else {
      detailsPanelController.open(origin, focusPanel);
    }
    carouselController.reflow();

    watchPanelController.cancel();
    const loadFullDetails = async (): Promise<void> => {
      const token = coordinator.start("details");
      let mediaType = movie.mediaType;
      let tmdbId = movie.tmdbId;
      if ((!mediaType || !tmdbId) && resolver.tmdbEnabled) {
        try {
          const summary = await resolver.resolveTmdb(movie.id, "interactive", token);
          if (generation !== detailsGeneration || selectedId !== id || !token.isCurrent(coordinator)) return;
          mediaType = summary.mediaType;
          tmdbId = summary.tmdbId;
        } catch {
          return;
        }
      }
      if (!mediaType || !tmdbId) return;
      if (generation === detailsGeneration && selectedId === id) {
        void watchPanelController.loadTitle(mediaType, tmdbId);
      }
      try {
        const details = await resolver.fetchTmdbDetails(mediaType, tmdbId, "interactive", token);
        if (generation !== detailsGeneration || selectedId !== id || !token.isCurrent(coordinator)) return;
        renderFullAbout(details, title);
        renderSourceAction(movie, details);
      } catch {
        if (generation !== detailsGeneration || selectedId !== id) return;
      }
    };
    void track(loadFullDetails());
  }

  function openTemporaryDetails(movie: Movie): void {
    const generation = ++detailsGeneration;
    legacyMovieId = movie.id;
    detailsOpenId = null;
    selectedId = null;
    detailsPanel.hidden = false;
    boardWorkspace.setAttribute("data-details-open", "true");
    carouselController.setDetailsOpen(true);
    const title = movie.title || movie.id;
    setDetailsTitle(title);
    renderBasicAbout(title);
    renderSourceAction(movie);
    detailsLegacyContext.hidden = false;
    detailsLegacyAdd.disabled = board.isFull();
    detailsLegacyAdd.textContent = board.isFull() ? "Board is full" : "Add to board";
    detailsPanelController.open(detailsLegacyAdd, true);
    carouselController.reflow();

    watchPanelController.cancel();
    if (movie.tmdbId && movie.mediaType) {
      void watchPanelController.loadTitle(movie.mediaType, movie.tmdbId);
      void track((async () => {
        const token = coordinator.start("details");
        try {
          const details = await resolver.fetchTmdbDetails(movie.mediaType!, movie.tmdbId!, "interactive", token);
          if (generation !== detailsGeneration || legacyMovieId !== movie.id || !token.isCurrent(coordinator)) return;
          renderFullAbout(details, title);
          renderSourceAction(movie, details);
        } catch {
          if (generation === detailsGeneration && legacyMovieId === movie.id) {
            renderBasicAbout(title);
            renderSourceAction(movie);
          }
        }
      })());
    }
  }

  function openLegacyError(title: string, message: string): void {
    legacyMovieId = null;
    detailsOpenId = null;
    detailsGeneration += 1;
    detailsPanel.hidden = false;
    boardWorkspace.setAttribute("data-details-open", "true");
    carouselController.setDetailsOpen(true);
    setDetailsTitle(title);
    replaceContent(
      byId(doc, "details-about-content"),
      el(doc, "p", "details-panel__about-title", title),
      el(doc, "p", "details-panel__overview", message),
    );
    byId(doc, "details-panel-source").hidden = true;
    detailsLegacyContext.hidden = true;
    detailsPanelController.open(detailsLegacyAdd, true);
    carouselController.reflow();
  }

  function openLegacyReference(): boolean {
    const params = new URL(win.location.href).searchParams;
    if (params.get("details") !== "1") return false;
    const id = params.get("id");
    const tmdb = params.get("tmdb");

    if (id !== null) {
      if (!isImdbId(id)) {
        openLegacyError("Invalid legacy link", "That IMDb title reference is not valid.");
        return true;
      }
      if (board.hasId(id)) {
        openDetails(id, true);
        return true;
      }
      void track(resolver.resolve(id, "interactive").then((details) => {
        const temporary: Movie = {
          id,
          title: details.title,
          year: details.year ?? null,
          rating: details.rating ?? null,
          posterUrl: details.posterUrl,
          status: "ready",
          source: details.source,
          tmdbId: details.tmdbId,
          mediaType: details.mediaType,
        };
        openTemporaryDetails(temporary);
      }).catch(() => {
        openLegacyError("Title unavailable", "Could not load details for that legacy IMDb link.");
      }));
      return true;
    }

    if (tmdb !== null) {
      if (!resolver.tmdbEnabled || params.get("error") === "tmdb-key") {
        openLegacyError("TMDB key required", `${TMDB_KEYLESS_MESSAGE} Paste an IMDb link instead.`);
        return true;
      }
      const parsed = parseTmdbParam(tmdb);
      if (!parsed) {
        openLegacyError("Invalid legacy link", "That TMDB title reference is not valid.");
        return true;
      }
      void track(resolver.resolveImdbId(parsed.type, parsed.id, "interactive").then((resolvedId) => {
        if (!resolvedId) {
          openLegacyError("TMDB title unavailable", "That TMDB title has no IMDb id.");
          return;
        }
        if (board.hasId(resolvedId)) {
          openDetails(resolvedId, true);
        } else {
          void track(openLegacyReferenceForId(resolvedId));
        }
      }).catch(() => {
        openLegacyError("Could not resolve TMDB title", "The legacy TMDB title could not be resolved.");
      }));
      return true;
    }
    return false;
  }

  async function openLegacyReferenceForId(id: string): Promise<void> {
    try {
      const details = await resolver.resolve(id, "interactive");
      const temporary: Movie = {
        id,
        title: details.title,
        year: details.year ?? null,
        rating: details.rating ?? null,
        posterUrl: details.posterUrl,
        status: "ready",
        source: details.source,
        tmdbId: details.tmdbId,
        mediaType: details.mediaType,
      };
      openTemporaryDetails(temporary);
    } catch {
      openLegacyError("Title unavailable", "Could not load details for that legacy title.");
    }
  }

  function closeDetails(): void {
    if (detailsPanel.hidden) return;
    detailsOpenId = null;
    legacyMovieId = null;
    detailsLegacyContext.hidden = true;
    detailsGeneration += 1;
    coordinator.invalidate("details");
    detailsPanelController.close();
  }

  function clearBoard(): void {
    if (board.count() === 0) return;
    board.clear();
    votes.byId = {};
    saveVotes(storage, votes);
    selectedId = null;
    closeDetails();
    render();
    addMoviesBtn.focus();
    say("Board cleared.");
  }

  grid.addEventListener("click", (event) => {
    const card = (event.target as Element | null)?.closest<HTMLElement>(".menu__card");
    if (!card?.dataset.id) return;
    if (doc.documentElement.dataset.layout === "feed") {
      cardFlipController?.activate(card);
      return;
    }
    selectedId = card.dataset.id;
    render();
    cardFor(selectedId)?.focus();
    if (!detailsPanel.hidden) openDetails(selectedId, false);
  });

  doc.addEventListener("keydown", (event) => {
    if (event.defaultPrevented) return;
    const target = event.target;
    if (
      typeof (target as HTMLElement | null)?.closest === "function" &&
      (target as HTMLElement).closest(".details-panel, [role='dialog'], input, textarea, select, [contenteditable='true']")
    ) return;
    const active = doc.activeElement as HTMLElement | null;
    const top = Boolean(active?.closest(".site-head__zone--budget, .site-head__zone--readiness"));
    const card = Boolean(active?.closest(".menu__card"));
    const rail = Boolean(active?.closest("#command-rail"));
    const vertical = event.key === "ArrowUp" || event.key === "ArrowDown";
    const topArrow = top && (vertical || event.key === "ArrowLeft" || event.key === "ArrowRight");
    const topActivation = top && (event.key === "Enter" || event.key === " ");
    const feed = doc.documentElement.dataset.layout === "feed";
    const cardVertical = card && event.key === "ArrowUp" && !feed;
    const railUp = rail && event.key === "ArrowUp";
    if (topArrow || topActivation || cardVertical || railUp) spatialShell.handleKey(event);
  }, true);

  grid.addEventListener("keydown", (event) => {
    if (event.defaultPrevented) return;
    const card = (event.target as Element | null)?.closest<HTMLElement>(".menu__card");
    if (!card?.dataset.id) return;
    const ids = board.list().map((movie) => movie.id);
    const index = ids.indexOf(card.dataset.id);
    if (doc.documentElement.dataset.layout === "feed"
      && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex = index + delta;
      if (nextIndex < 0) {
        spatialShell.focus("top", 0);
        return;
      }
      if (nextIndex >= ids.length) {
        spatialShell.focus("rail", 0);
        return;
      }
      const nextId = ids[nextIndex]!;
      selectedId = nextId;
      carouselController.select(nextId);
      render();
      cardFor(nextId)?.focus();
      return;
    }
    if (doc.documentElement.dataset.layout === "feed"
      && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = Math.max(0, Math.min(ids.length - 1, index + delta));
      if (ids[nextIndex]) {
        selectedId = ids[nextIndex]!;
        carouselController.select(selectedId);
        render();
        cardFor(selectedId)?.focus();
        if (!detailsPanel.hidden) openDetails(selectedId, false);
      }
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const railDetails = byId<HTMLButtonElement>(doc, "rail-details");
      railDetails.disabled = false;
      railDetails.focus();
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (doc.documentElement.dataset.layout === "feed") {
        cardFlipController?.activate(card);
      } else {
        openDetails(card.dataset.id);
      }
    } else if (event.key === "Escape" || event.key === "Back") {
      event.preventDefault();
      closeDetails();
    }
  });

  doc.addEventListener("keydown", (event) => {
    if (event.defaultPrevented) return;
    const selector = byId(doc, "country-selector");
    const target = event.target as Node | null;
    if (!detailsPanel.hidden &&
      target &&
      !detailsPanel.contains(target) &&
      selector.hidden &&
      (event.key === "Escape" || event.key === "Back")) {
      event.preventDefault();
      closeDetails();
    }
  });

  byId(doc, "command-rail").addEventListener("keydown", (event) => {
    if (event.defaultPrevented) return;
    if (event.key === "ArrowUp") {
      event.preventDefault();
      (selectedId ? cardFor(selectedId) : addMoviesBtn)?.focus();
      return;
    }
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const items = [...byId(doc, "command-rail").querySelectorAll<HTMLElement>("button:not([disabled])")];
    const active = doc.activeElement as HTMLElement | null;
    const index = active ? items.indexOf(active) : -1;
    if (index < 0) return;
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const next = Math.max(0, Math.min(items.length - 1, index + delta));
    items[next]?.focus();
  });

  doc.addEventListener("keydown", (event) => {
    if (event.defaultPrevented) return;
    if (normalizeRemoteKey(event) !== "Enter" && event.key !== " ") return;
    const active = doc.activeElement as HTMLElement | null;
    if (!active?.matches("button, [role='button'], a[href]")) return;
    if (active.closest(".menu__card")) return;
    event.preventDefault();
    active.click();
  });
  byId(doc, "budget-minus").addEventListener("click", () => changeBudget(votes.budget - 1));
  byId(doc, "budget-plus").addEventListener("click", () => changeBudget(votes.budget + 1));
  detailsRemove.addEventListener("click", () => {
    if (doc.documentElement.dataset.layout !== "feed" || !detailsOpenId) return;
    removeMovie(detailsOpenId);
  });

  /* ---- clear all ---- */
  const clearModalEl = byId(doc, "clear-modal");
  const clearConfirm = byId<HTMLButtonElement>(doc, "clear-confirm");
  const clearCancel = clearModalEl.querySelector<HTMLButtonElement>(".modal__cancel")!;
  const clearCount = byId(doc, "clear-modal-count");
  const clearDialog = new BoardDialogController({
    document: doc,
    window: win,
    root: clearModalEl,
    onClose: () => {
      if (board.count() === 0) addMoviesBtn.focus();
      else clearAllBtn.focus();
    },
  });

  function openClearDialog(): void {
    if (board.count() === 0) return;
    clearCount.textContent = String(board.count());
    clearDialog.open(clearCancel);
  }

  clearAllBtn.addEventListener("click", openClearDialog);
  clearConfirm.addEventListener("click", () => {
    clearBoard();
    clearDialog.close();
  });

  /* ---- add and budget dialogs ---- */
  const addModalEl = byId(doc, "add-modal");
  const addMethodList = byId(doc, "add-method-list");
  const addAdvancedScreen = byId(doc, "add-screen-advanced");
  const addSearchScreen = byId(doc, "add-screen-search");
  const addLinkScreen = byId(doc, "add-screen-link");
  const addUsernameScreen = byId(doc, "add-screen-username");
  const addGistScreen = byId(doc, "add-screen-gist");
  const addDialog = new BoardDialogController({
    document: doc,
    window: win,
    root: addModalEl,
    choiceGroups: [addMethodList, addAdvancedScreen],
    onClose: () => {
      setAddScreenState("MAIN");
      titleSearchGeneration += 1;
      gistGeneration += 1;
      boardSearch.cancel();
      titleSearchController.cancel();
      replaceContent(titleSearchResults);
      titleSearchStatus.textContent = "";
      gistStatus.textContent = "";
      gistUsernameStatus.textContent = "";
      clearPicklist();
    },
    onBack: (target) => {
      if (target?.id === "add-method-list") setAddScreenState("MAIN");
      else if (target?.id === "add-screen-advanced") {
        setAddScreenState("ADVANCED");
        gistGeneration += 1;
        clearPicklist();
        gistStatus.textContent = "";
        gistUsernameStatus.textContent = "";
      } else if (target?.id === "add-screen-search") setAddScreenState("SEARCH");
      titleSearchGeneration += 1;
      titleSearchController.cancel();
      clearTitleSearchResults();
      titleSearchStatus.textContent = "";
    },
  });
  type AddScreenState = "MAIN" | "SEARCH" | "ADVANCED" | "LINK" | "USERNAME" | "GIST";
  let addScreenState: AddScreenState = "MAIN";

  function setAddScreenState(state: AddScreenState): void {
    addScreenState = state;
    addModalEl.dataset.screen = addScreenState;
  }

  function openAddDialog(): void {
    if (board.isFull()) return;
    addMoviesBtn.focus();
    setAddScreenState("MAIN");
    addDialog.open(byId(doc, "add-method-search"), [
      addMethodList,
      addSearchScreen,
      addAdvancedScreen,
      addGistScreen,
      addLinkScreen,
      addUsernameScreen,
    ]);
  }

  byId(doc, "add-method-search").addEventListener("click", () => {
    setAddScreenState("SEARCH");
    addDialog.pushScreen(addSearchScreen, byId(doc, "add-method-search"));
    titleSearchInput.focus();
  });
  byId(doc, "add-method-advanced").addEventListener("click", () => {
    setAddScreenState("ADVANCED");
    addDialog.pushScreen(addAdvancedScreen, byId(doc, "add-method-advanced"));
  });
  byId(doc, "add-route-link").addEventListener("click", () => {
    setAddScreenState("LINK");
    addDialog.pushScreen(addLinkScreen, byId(doc, "add-route-link"));
    adderInput.focus();
  });
  byId(doc, "add-route-username").addEventListener("click", () => {
    setAddScreenState("USERNAME");
    addDialog.pushScreen(addUsernameScreen, byId(doc, "add-route-username"));
    gistUsernameInput.focus();
  });
  byId(doc, "add-route-gist").addEventListener("click", () => {
    setAddScreenState("GIST");
    addDialog.pushScreen(addGistScreen, byId(doc, "add-route-gist"));
    gistInput.focus();
  });

  let titleSearchGeneration = 0;

  function clearTitleSearchResults(): void {
    replaceContent(titleSearchResults);
  }

  function activateTitleSearchResult(candidate: TmdbTitleCandidate): void {
    const buttons = [...titleSearchResults.querySelectorAll<HTMLButtonElement>(".title-search__result")];
    const selectedRow = buttons.find((button) =>
      button.dataset.mediaType === candidate.mediaType
      && button.dataset.tmdbId === String(candidate.tmdbId));
    buttons.forEach((button) => { button.disabled = true; });
    titleSearchInput.focus();
    titleSearchStatus.textContent = "Resolving title…";
    titleSearchController.beginResolving(candidate);
    const activationGeneration = titleSearchGeneration;

    void track(boardSearch.select(candidate).then((outcome) => {
      if (activationGeneration !== titleSearchGeneration) return;
      if (outcome.kind === "added") {
        selectedId = outcome.imdbId;
        render();
        enqueueHydration(outcome.imdbId);
        say(summaryText({ addedIds: [outcome.imdbId], duplicates: 0, invalid: 0, skipped: 0, full: board.isFull() }));
        titleSearchController.finishResolving();
        addDialog.close();
        cardFor(outcome.imdbId)?.focus();
        return;
      }
      if (outcome.kind === "duplicate") {
        titleSearchStatus.textContent = "That title is already on the board.";
        say("That movie is already on the board.", true);
      } else if (outcome.kind === "full") {
        titleSearchStatus.textContent = "The board is full. Remove a movie and try again.";
        say("The board is full.", true);
      } else if (outcome.kind === "no-imdb") {
        titleSearchStatus.textContent = "This title cannot be added. Choose another result.";
        say("This title cannot be added.", true);
      } else if (outcome.kind === "keyless") {
        titleSearchStatus.textContent = "Title search is unavailable. Paste an IMDb link or import a gist.";
      } else {
        titleSearchStatus.textContent = "This title cannot be added. Choose another result.";
        say("This title cannot be added.", true);
      }
      titleSearchController.finishResolving();
      buttons.forEach((button) => { button.disabled = false; });
      selectedRow?.focus();
    }));
  }

  function renderTitleSearchResults(results: TmdbTitleCandidate[]): void {
    clearTitleSearchResults();
    if (results.length === 0) {
      titleSearchStatus.textContent = "No movies found. Try another name.";
      titleSearchInput.focus();
      return;
    }

    titleSearchStatus.textContent = `${results.length} ${results.length === 1 ? "result" : "results"} found.`;
    results.forEach((candidate, index) => {
      const row = el(doc, "button", "title-search__result");
      row.type = "button";
      row.setAttribute("role", "option");
      row.dataset.mediaType = candidate.mediaType;
      row.dataset.tmdbId = String(candidate.tmdbId);

      const title = el(doc, "span", "title-search__title", candidate.title);
      const meta = el(doc, "span", "title-search__meta");
      meta.textContent = [
        candidate.year !== null ? String(candidate.year) : "Year unavailable",
        candidate.mediaType === "tv" ? "TV" : "Movie",
        candidate.rating !== null ? `TMDB ${candidate.rating.toFixed(1)}` : null,
      ].filter((part): part is string => part !== null).join(" · ");
      row.append(title, meta);

      row.addEventListener("click", () => activateTitleSearchResult(candidate));
      row.addEventListener("keydown", (event) => {
        const key = normalizeRemoteKey(event);
        if (key === "Enter") {
          event.preventDefault();
          row.click();
        } else if (key === "ArrowDown" || key === "ArrowUp") {
          event.preventDefault();
          const items = [...titleSearchResults.querySelectorAll<HTMLButtonElement>(".title-search__result")];
          if (key === "ArrowDown") {
            if (index < items.length - 1) items[index + 1]?.focus();
            else titleSearchSubmit.focus();
          } else if (index > 0) {
            items[index - 1]?.focus();
          } else {
            items[0]?.focus();
          }
        } else {
          routeAddDialogCancellation(event, key);
        }
      });
      titleSearchResults.append(row);
    });
  }

  titleSearchController.subscribe((state) => {
    if (state.kind === "idle") {
      titleSearchSubmit.disabled = false;
    } else if (state.kind === "loading") {
      titleSearchSubmit.disabled = false;
      titleSearchStatus.textContent = "Searching…";
    } else if (state.kind === "results") {
      titleSearchSubmit.disabled = false;
      renderTitleSearchResults(state.results);
      titleSearchResults.querySelector<HTMLButtonElement>(".title-search__result")?.focus();
    } else if (state.kind === "empty") {
      titleSearchSubmit.disabled = false;
      renderTitleSearchResults([]);
    } else if (state.kind === "error") {
      titleSearchSubmit.disabled = false;
      titleSearchStatus.textContent = state.message;
      titleSearchSubmit.focus();
    } else if (state.kind === "resolving-result") {
      titleSearchSubmit.disabled = true;
      titleSearchStatus.textContent = "Resolving title…";
    }
  });

  titleSearchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    titleSearchGeneration += 1;
    clearTitleSearchResults();
    void track(titleSearchController.search(titleSearchInput.value));
  });

  titleSearchInput.addEventListener("keydown", (event) => {
    const key = normalizeRemoteKey(event);
    if (key === "Enter") {
      event.preventDefault();
      titleSearchForm.requestSubmit();
      return;
    }
    if (key === "ArrowUp" || key === "ArrowDown") {
      // Arrow keys belong to text editing while the input has focus.
      return;
    }
    if (key === "Escape") titleSearchInput.value = "";
    routeAddDialogCancellation(event, key);
  });

  titleSearchSubmit.addEventListener("keydown", (event) => {
    if (normalizeRemoteKey(event) !== "ArrowUp") return;
    event.preventDefault();
    event.stopPropagation();
    const items = [...titleSearchResults.querySelectorAll<HTMLButtonElement>(".title-search__result")];
    items[items.length - 1]?.focus();
  });

  detailsClose.addEventListener("click", () => closeDetails());
  detailsLegacyAdd.addEventListener("click", () => {
    if (!legacyMovieId || board.hasId(legacyMovieId)) return;
    if (board.isFull()) {
      detailsLegacyAdd.textContent = "Board is full";
      detailsLegacyAdd.disabled = true;
      return;
    }
    const id = legacyMovieId;
    const outcome = handleAdd(`https://www.imdb.com/title/${id}/`, false, true);
    void track(Promise.resolve(outcome).then((summary) => {
      if (summary.addedIds.includes(id)) {
        detailsLegacyAdd.textContent = "On your board";
        detailsLegacyAdd.disabled = true;
        const message = detailsLegacyContext.querySelector("p");
        if (message) replaceContent(message, doc.createTextNode("This title is on your board."));
        render();
      }
    }));
  });

  /* ---- winner reveal ---- */
  const winnerEl = byId(doc, "winner-modal");
  let winnerResults: WinnerResultsController;
  const winnerModal = createModal(doc, winnerEl, () => winnerResults.handleModalClose());
  winnerResults = new WinnerResultsController({
    document: doc,
    window: win,
    root: winnerEl,
    modal: winnerModal,
    limits,
    getResult: () => tallyResults(board.list(), votes.byId, votes.budget),
  });

  showWinnerBtn.addEventListener("click", () => {
    const result = winnerResults.open();
    if (!result.ok) {
      if (result.reason === "missing-votes") {
        say(`Allocate ${result.remaining} more ${result.remaining === 1 ? "vote" : "votes"} before revealing the winner.`, true);
      } else if (result.reason === "no-votable-movies") {
        say("None of tonight's movies loaded — nothing to reveal yet.", true);
      } else {
        say("Add some movies to the board first.", true);
      }
      return;
    }
  });

  /* ---- boot ---- */
  const rotateLandscape = byId(doc, "rotate-landscape");
  const boardShell = byId(doc, "board-shell");
  new LayoutModeController({
    window: win,
    shell: boardShell,
    notice: rotateLandscape,
    onModeChange: (mode) => {
      const topClear = byId(doc, "feed-top-clear");
      const railClear = byId(doc, "rail-clear-home");
      const railRemove = byId<HTMLButtonElement>(doc, "rail-remove");
      if (mode === "feed") {
        topClear.hidden = false;
        topClear.append(clearAllBtn);
      } else {
        topClear.hidden = true;
        railClear.append(clearAllBtn);
      }
      railRemove.hidden = mode === "feed";
      detailsRemove.hidden = mode !== "feed";
      detailsRemoveZone.hidden = mode !== "feed";
      carouselController.reflow();
      syncSpatialShell();
    },
    getCardBackOpen: () => cardFlipController?.isOpen ?? false,
    setCardBackOpen: (open) => {
      const card = selectedId ? cardFor(selectedId) : null;
      if (open && card) {
        cardFlipController?.activate(card);
      } else {
        cardFlipController?.flipBack();
      }
    },
  });
  render();
  const legacyOwnsFocus = openLegacyReference();
  const active = doc.activeElement;
  const visibleDialog = [...doc.querySelectorAll<HTMLElement>("[role='dialog']")]
    .some((dialog) => dialog.closest("[hidden]") === null);
  const visibleSurfaceOwnsFocus = !detailsPanel.hidden
    || visibleDialog
    || (active !== null && active !== doc.body && active !== doc.documentElement);
  if (!legacyOwnsFocus && !visibleSurfaceOwnsFocus) {
    if (selectedId) {
      const index = board.list().findIndex((movie) => movie.id === selectedId);
      spatialShell.focus("cards", index);
    } else {
      const railIndex = [...byId(doc, "command-rail").querySelectorAll<HTMLElement>("button:not([disabled])")]
        .indexOf(addMoviesBtn);
      spatialShell.focus("rail", railIndex);
    }
  }
  for (const movie of board.needsHydration()) enqueueHydration(movie.id);
  if (resolver.tmdbEnabled) for (const movie of board.needsEnrichment()) enqueueEnrichment(movie.id);

  return {
    async idle() {
      while (pending.size > 0) await Promise.allSettled([...pending]);
    },
  };
}
