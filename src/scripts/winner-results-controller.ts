import { limits, type LimitPolicy } from "../lib/limits";
import { POSTER_FALLBACK } from "../lib/poster";
import type { TallyResult, WinnerRow } from "../lib/winner";
import { byId, el, replaceContent } from "./dom";
import type { Modal } from "./modal";
import { normalizeRemoteKey } from "./remote-key";

export interface WinnerResultsControllerOptions {
  document: Document;
  window: Window;
  root: HTMLElement;
  modal: Modal;
  getResult: () => TallyResult;
  limits?: Pick<LimitPolicy, "MAX_CARDS">;
}

export class WinnerResultsController {
  private readonly document: Document;
  private readonly window: Window;
  private readonly root: HTMLElement;
  private readonly modal: Modal;
  private readonly getResult: () => TallyResult;
  private readonly rowLimit: number;
  private readonly body: HTMLElement;

  constructor(options: WinnerResultsControllerOptions) {
    this.document = options.document;
    this.window = options.window;
    this.root = options.root;
    this.modal = options.modal;
    this.getResult = options.getResult;
    this.rowLimit = (options.limits ?? limits).MAX_CARDS;
    this.body = byId(options.document, "winner-results-body");

    this.root.addEventListener("keydown", (event) => this.onKeyDown(event));
  }

  open(): TallyResult {
    const result = this.getResult();
    if (!result.ok) return result;

    this.render(result);
    this.body.scrollTop = 0;
    this.root.classList.add("is-revealing");
    this.modal.open(byId(this.document, "winner-close"));
    return result;
  }

  close(): void {
    this.modal.close();
    this.handleModalClose();
  }

  handleModalClose(): void {
    this.root.classList.remove("is-revealing");
    this.body.scrollTop = 0;
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (!this.modal.isOpen()) return;
    const key = normalizeRemoteKey(event);
    if (key !== "ArrowUp" && key !== "ArrowDown") return;

    event.preventDefault();
    event.stopPropagation();
    const viewportStep = Math.round(this.window.innerHeight * 0.2);
    const step = Math.max(this.body.clientHeight, viewportStep);
    const direction = key === "ArrowDown" ? 1 : -1;
    this.body.scrollTop = Math.max(0, this.body.scrollTop + direction * step);
  }

  private render(result: Extract<TallyResult, { ok: true }>): void {
    const winner = result.rows.find((row) => row.id === result.winnerId) ?? result.rows[0];
    if (!winner) throw new Error("A successful winner result must include at least one row");

    this.renderWinner(winner);
    const rows = result.rows
      .slice(0, this.rowLimit)
      .map((row, index) => this.renderRow(row, index, row.id === result.winnerId));
    replaceContent(byId(this.document, "winner-rows"), ...rows);
  }

  private renderWinner(winner: WinnerRow): void {
    const title = winner.title || "Untitled movie";
    const poster = byId<HTMLImageElement>(this.document, "winner-poster");
    poster.alt = `${title} poster`;
    poster.src = winner.posterUrl || POSTER_FALLBACK;
    poster.addEventListener("error", () => {
      if (poster.getAttribute("src") !== POSTER_FALLBACK) poster.src = POSTER_FALLBACK;
    }, { once: true });
    byId(this.document, "winner-title").textContent = title;
    byId(this.document, "winner-year").textContent = winner.year === null ? "Year unavailable" : String(winner.year);
    byId(this.document, "winner-votes").textContent = this.plural(winner.votes, "vote", "votes");
    byId(this.document, "winner-share").textContent = `${winner.pct}%`;
  }

  private renderRow(row: WinnerRow, index: number, isWinner: boolean): HTMLLIElement {
    const item = el(this.document, "li", isWinner ? "winner-row winner-row--winner" : "winner-row");
    item.dataset.id = row.id;

    const rank = el(this.document, "span", "winner-row__rank", String(index + 1));
    rank.setAttribute("aria-hidden", "true");

    const poster = el(this.document, "img", "winner-row__thumb");
    poster.alt = "";
    poster.loading = "lazy";
    poster.src = row.posterUrl || POSTER_FALLBACK;
    poster.addEventListener("error", () => {
      if (poster.getAttribute("src") !== POSTER_FALLBACK) poster.src = POSTER_FALLBACK;
    }, { once: true });

    const share = el(this.document, "span", "winner-row__pct", `${row.pct}%`);
    share.setAttribute("aria-label", `${row.pct} percent`);

    item.append(
      rank,
      poster,
      el(this.document, "span", "winner-row__title", row.title || "Untitled movie"),
      el(this.document, "span", "winner-row__votes", this.plural(row.votes, "vote", "votes")),
      share,
    );
    return item;
  }

  private plural(value: number, singular: string, plural: string): string {
    return `${value} ${value === 1 ? singular : plural}`;
  }
}
