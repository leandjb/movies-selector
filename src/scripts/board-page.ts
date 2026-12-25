import { createBoard, MAX_CARDS, type AddSummary } from "../lib/board";
import { config } from "../lib/config";
import { classifyGistRef, fetchGistText, GistError, type GistErrorCode } from "../lib/gist";
import { listUserGists, type GistSummary } from "../lib/gists-list";
import { createResolver } from "../lib/metadata/resolve";
import { parseTitleRefs, TMDB_KEYLESS_MESSAGE, type TmdbRef } from "../lib/links";
import { POSTER_FALLBACK } from "../lib/poster";
import { createQueue } from "../lib/queue";
import { loadGistUser, loadVotes, saveGistUser, saveVotes } from "../lib/storage";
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
import { tallyResults, type TallyResult } from "../lib/winner";
import { createCard, fillCard } from "./cards";
import { byId, el, safeStorage, type Win } from "./dom";
import { createModal } from "./modal";
import { mountToasts } from "./toasts";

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
  const baseUrl = options.baseUrl ?? import.meta.env.BASE_URL;
  const storage = safeStorage(win);

  const resolver = createResolver({ fetch: options.fetch, tmdbKey: options.tmdbKey ?? config.tmdbKey });
  const queue = createQueue<Job, JobResult>({
    worker: (job) => {
      if (job.kind === "resolve") return resolver.resolveImdbId(job.ref.type, job.ref.id);
      return job.kind === "enrich" ? resolver.resolveTmdb(job.id) : resolver.resolve(job.id);
    },
    concurrency: options.queue?.concurrency ?? 3,
    gap: options.queue?.gap,
    jitter: options.queue?.jitter,
  });

  const board = createBoard(storage);
  board.load();
  const votes = loadVotes(storage);

  // Restored state is reconciled before the first paint: orphans, unvotable movies, and an over-budget total.
  const reconciled = [pruneOrphans(votes, board.movies), stripUnvotable(votes, board.movies).length > 0];
  const before = totalAllocated(votes);
  trimExcess(votes, board.movies);
  if (reconciled.some(Boolean) || totalAllocated(votes) !== before) saveVotes(storage, votes);

  /* ---- elements ---- */
  const grid = byId<HTMLOListElement>(doc, "movie-grid");
  const boardNote = byId(doc, "board-note");
  const budgetValue = byId(doc, "budget-value");
  const budgetRemaining = byId(doc, "budget-remaining");
  const budgetProgress = byId(doc, "budget-progress");
  const budgetBar = byId(doc, "budget-bar");
  const showWinnerBtn = byId<HTMLButtonElement>(doc, "show-winner");
  const adderForm = byId<HTMLFormElement>(doc, "adder-form");
  const adderInput = byId<HTMLInputElement>(doc, "imdb-input");
  const adderAdd = byId<HTMLButtonElement>(doc, "adder-add");
  const gistInput = byId<HTMLInputElement>(doc, "gist-input");
  const gistImportBtn = byId<HTMLButtonElement>(doc, "gist-import");
  const gistPicklist = byId(doc, "gist-picklist");
  const countChip = byId(doc, "board-count-chip");
  const votesPill = byId(doc, "votes-pill");
  const votesPillLabel = byId(doc, "votes-pill-label");
  const clearAllBtn = byId<HTMLButtonElement>(doc, "clear-all");

  const toasts = mountToasts(doc, byId(doc, "toast-region"), options.toastDuration);
  const say = (message: string, error = false) => toasts.show(message, { type: error ? "error" : "info" });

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
      share: allocatedTo(votes, movie.id) / maxAllocated(),
      votes: allocatedTo(votes, movie.id),
      canAddVote: remaining(votes) > 0,
      baseUrl,
    };
  }

  function renderTopbar(): void {
    const model = view({ budget: votes.budget, allocated: totalAllocated(votes), count: board.count(), limit: MAX_CARDS });
    countChip.textContent = model.chip;
    votesPillLabel.textContent = model.pill.label;
    votesPill.classList.toggle("pill--ready", model.pill.state === "ready");
    votesPill.classList.toggle("pill--missing", model.pill.state === "missing");
    votesPill.setAttribute("aria-label", model.pill.ariaLabel);

    const given = Math.min(votes.budget, totalAllocated(votes));
    budgetBar.style.width = `${votes.budget > 0 ? Math.round((given / votes.budget) * 100) : 0}%`;
    budgetProgress.setAttribute("aria-valuemax", String(votes.budget));
    budgetProgress.setAttribute("aria-valuenow", String(given));
  }

  function renderEmptyState(): HTMLElement {
    const li = el(doc, "li", "menu__empty");
    li.append(
      el(doc, "h3", undefined, "Your shortlist is empty"),
      el(doc, "p", undefined, "Paste an IMDb link above or import a gist to build tonight's feature."),
    );
    return li;
  }

  /** Reconciles the grid by movie id: existing cards update in place (keeping focus), new ones are created. */
  function render(): void {
    const movies = board.list();
    if (movies.length === 0) {
      if (!grid.querySelector(".menu__empty")) grid.replaceChildren(renderEmptyState());
    } else {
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

    budgetValue.textContent = String(votes.budget);
    const left = remaining(votes);
    budgetRemaining.textContent = `${plural(left, "vote", "votes")} left`;

    const empty = movies.length === 0;
    boardNote.textContent = empty
      ? "Build tonight's shortlist — paste an IMDb link or import a gist."
      : "Allocate your votes quietly — the winner comes out when you call it.";
    clearAllBtn.disabled = empty;
    showWinnerBtn.disabled = empty;

    const full = board.isFull();
    adderAdd.disabled = full || resolving > 0;
    adderInput.disabled = full;
    adderInput.placeholder = full ? "Board is full (9 / 9)" : ADDER_PLACEHOLDER;
    renderTopbar();
  }

  /** After a vote re-render, keep keyboard focus on the control that was used, or on the card's remove control. */
  function restoreFocus(id: string, direction: "inc" | "dec"): void {
    const card = cardFor(id);
    if (!card) return;
    let target = card.querySelector<HTMLButtonElement>(`[data-vote][data-direction="${direction}"]`);
    if (!target || target.disabled) target = card.querySelector<HTMLButtonElement>("[data-remove]");
    target?.focus();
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
  function handleAdd(raw: string, announce = true): AddSummary | Promise<AddSummary> {
    const outcome = addLinks(raw);
    return outcome instanceof Promise ? outcome.then((o) => finishAdd(o, announce)) : finishAdd(outcome, announce);
  }

  adderForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = adderInput.value.trim();
    if (!value) return;
    void track(Promise.resolve(handleAdd(value)));
    adderInput.value = "";
  });

  /* ---- gist import ---- */
  function clearPicklist(): void {
    gistPicklist.replaceChildren();
  }

  function renderPicklist(gists: GistSummary[]): void {
    clearPicklist();
    for (const g of gists) {
      const btn = el(doc, "button", "gist-picklist__item");
      btn.type = "button";
      btn.dataset.gistId = g.id;
      btn.append(el(doc, "span", "gist-picklist__title", g.title));
      const date = g.date ? new Date(g.date).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";
      if (date) btn.append(el(doc, "span", "gist-picklist__date", date));
      btn.addEventListener("click", () => void track(importGist(g.id)));
      gistPicklist.append(btn);
    }
    gistPicklist.querySelector<HTMLElement>(".gist-picklist__item")?.focus();
  }

  gistPicklist.addEventListener("keydown", (event) => {
    const items = [...gistPicklist.querySelectorAll<HTMLElement>(".gist-picklist__item")];
    const index = items.indexOf(doc.activeElement as HTMLElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = event.key === "ArrowDown" ? Math.min(items.length - 1, index + 1) : Math.max(0, index - 1);
      items[next]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      clearPicklist();
      gistInput.focus();
    }
  });

  async function importGist(ref: string): Promise<void> {
    clearPicklist();
    gistImportBtn.disabled = true;
    try {
      const { name, content } = await fetchGistText(ref, options.fetch);
      const summary = await handleAdd(content, false);
      say(`Imported ${name}: ${summaryText(summary) || "no IMDb or TMDB links found"}`);
      gistInput.value = "";
    } catch (err) {
      say((err instanceof GistError && GIST_ERRORS[err.code]) || "Could not import that gist.", true);
    } finally {
      gistImportBtn.disabled = false;
    }
  }

  async function discoverGists(username: string): Promise<void> {
    gistImportBtn.disabled = true;
    clearPicklist();
    try {
      const gists = await listUserGists(username, options.fetch);
      saveGistUser(storage, username);
      renderPicklist(gists);
    } catch (err) {
      say((err instanceof GistError && GIST_LIST_ERRORS[err.code]) || "Could not fetch gists for that user.", true);
    } finally {
      gistImportBtn.disabled = false;
    }
  }

  function handleGistImport(): Promise<void> {
    const ref = gistInput.value.trim();
    if (!ref) {
      say("Paste a gist URL or ID first.", true);
      gistInput.focus();
      return Promise.resolve();
    }
    const kind = classifyGistRef(ref);
    if (kind === "empty" || kind === "invalid") {
      say("That doesn't look like a gist URL, ID, or username.", true);
      gistInput.focus();
      return Promise.resolve();
    }
    return kind === "username" ? discoverGists(ref) : importGist(ref);
  }

  gistImportBtn.addEventListener("click", () => void track(handleGistImport()));
  gistInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void track(handleGistImport());
    }
    if (event.key === "Escape" && gistPicklist.children.length > 0) clearPicklist();
  });

  const savedUser = loadGistUser(storage);
  if (savedUser && !gistInput.value) {
    gistInput.value = savedUser;
    gistInput.placeholder = `Username: ${savedUser} — or paste a gist URL`;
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
    restoreFocus(id, direction);
  }

  function removeMovie(id: string): void {
    if (!board.hasId(id)) return;
    const ordered = board.list();
    const index = ordered.findIndex((m) => m.id === id);
    board.remove(id);
    pruneOrphans(votes, board.movies);
    saveVotes(storage, votes);
    render();
    const next = ordered[index + 1] ?? ordered[index - 1];
    if (next) cardFor(next.id)?.querySelector<HTMLElement>("[data-remove]")?.focus();
    else adderInput.focus();
    say("Removed from the shortlist.");
  }

  grid.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    const removeBtn = target?.closest<HTMLElement>("[data-remove]");
    if (removeBtn) return removeMovie(removeBtn.dataset.remove!);
    const voteBtn = target?.closest<HTMLButtonElement>("[data-vote]");
    if (voteBtn && !voteBtn.disabled) vote(voteBtn.dataset.vote!, voteBtn.dataset.direction === "inc" ? "inc" : "dec");
  });
  byId(doc, "budget-minus").addEventListener("click", () => changeBudget(votes.budget - 1));
  byId(doc, "budget-plus").addEventListener("click", () => changeBudget(votes.budget + 1));

  /* ---- clear all ---- */
  const clearModalEl = byId(doc, "clear-modal");
  const clearModal = createModal(doc, clearModalEl);
  clearAllBtn.addEventListener("click", () => {
    if (board.count() === 0) return;
    byId(doc, "clear-modal-count").textContent = String(board.count());
    clearModal.open(byId(doc, "clear-confirm"));
  });
  byId(doc, "clear-confirm").addEventListener("click", () => {
    board.clear();
    votes.byId = {};
    saveVotes(storage, votes);
    clearModal.close();
    render();
    say("Board cleared.");
  });

  /* ---- winner reveal ---- */
  const winnerEl = byId(doc, "winner-modal");
  const winnerModal = createModal(doc, winnerEl, () => winnerEl.classList.remove("celebrating"));

  const posterImg = (className: string, url: string | null, alt: string): HTMLImageElement => {
    const img = el(doc, "img", className);
    img.alt = alt;
    img.loading = "lazy";
    img.src = url || POSTER_FALLBACK;
    img.addEventListener("error", () => {
      if (img.getAttribute("src") !== POSTER_FALLBACK) img.src = POSTER_FALLBACK;
    });
    return img;
  };

  function renderReveal(result: Extract<TallyResult, { ok: true }>): void {
    const winner = result.rows.find((r) => r.id === result.winnerId) ?? result.rows[0]!;
    const hero = byId(doc, "winner-hero");
    const poster = el(doc, "div", "winner-hero__poster");
    poster.append(posterImg("menu__poster", winner.posterUrl, `${winner.title || "Movie"} poster`));
    const meta = el(doc, "div", "winner-hero__meta");
    const pct = el(doc, "p", "winner-hero__pct", `${winner.pct}%`);
    pct.setAttribute("aria-hidden", "true");
    meta.append(
      pct,
      el(doc, "h3", "winner-hero__title", winner.title || "—"),
      el(doc, "p", "winner-hero__sub", `${winner.year !== null ? `${winner.year} · ` : ""}${plural(winner.votes, "vote", "votes")}`),
    );
    hero.replaceChildren(poster, meta);

    byId(doc, "winner-rows").replaceChildren(
      ...result.rows.map((r, i) => {
        const li = el(doc, "li", r.id === result.winnerId ? "winner-row winner-row--winner" : "winner-row");
        const rank = el(doc, "span", "winner-row__rank", String(i + 1));
        rank.setAttribute("aria-hidden", "true");
        const share = el(doc, "span", "winner-row__pct", `${r.pct}%`);
        share.setAttribute("aria-hidden", "true");
        li.append(
          rank,
          posterImg("winner-row__thumb", r.posterUrl, ""),
          el(doc, "span", "winner-row__title", r.title || "—"),
          el(doc, "span", "winner-row__votes", plural(r.votes, "vote", "votes")),
          share,
        );
        return li;
      }),
    );
  }

  showWinnerBtn.addEventListener("click", () => {
    const result = tallyResults(board.list(), votes.byId, votes.budget);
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
    renderReveal(result);
    winnerEl.classList.add("celebrating");
    winnerModal.open(winnerEl.querySelector<HTMLElement>("button:not([disabled])"));
  });

  /* ---- boot ---- */
  render();
  for (const movie of board.needsHydration()) enqueueHydration(movie.id);
  if (resolver.tmdbEnabled) for (const movie of board.needsEnrichment()) enqueueEnrichment(movie.id);

  return {
    async idle() {
      while (pending.size > 0) await Promise.allSettled([...pending]);
    },
  };
}
