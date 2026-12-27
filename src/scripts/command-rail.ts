import { isVotable } from "../lib/votes";
import type { Movie } from "../lib/types";

export interface CommandRailState {
  movie: Movie | null;
  votes: number;
  canAddVote: boolean;
  canClear: boolean;
  canAdd: boolean;
}

export interface CommandRailControllerOptions {
  document: Document;
  window: Window;
  root: HTMLElement;
  onDetails?: (id: string) => void;
  onDecrement?: (id: string) => void;
  onIncrement?: (id: string) => void;
  onRemove?: (id: string) => void;
  onClear?: () => void;
  onAdd?: () => void;
}

export class CommandRailController {
  readonly document: Document;
  readonly window: Window;
  readonly root: HTMLElement;
  private selected: Movie | null = null;

  constructor(options: CommandRailControllerOptions) {
    this.document = options.document;
    this.window = options.window;
    this.root = options.root;

    const get = <T extends HTMLElement>(id: string): T => this.document.getElementById(id) as T;
    get<HTMLButtonElement>("add-movies").addEventListener("click", () => options.onAdd?.());
    get<HTMLButtonElement>("rail-details").addEventListener("click", () => {
      if (this.selected) options.onDetails?.(this.selected.id);
    });
    get<HTMLButtonElement>("rail-vote-dec").addEventListener("click", () => {
      if (this.selected) options.onDecrement?.(this.selected.id);
    });
    get<HTMLButtonElement>("rail-vote-inc").addEventListener("click", () => {
      if (this.selected) options.onIncrement?.(this.selected.id);
    });
    get<HTMLButtonElement>("rail-remove").addEventListener("click", () => {
      if (this.selected) options.onRemove?.(this.selected.id);
    });
    get<HTMLButtonElement>("clear-all").addEventListener("click", () => options.onClear?.());
  }

  bind(state: CommandRailState): void {
    this.selected = state.movie;
    const get = <T extends HTMLElement>(id: string): T => this.document.getElementById(id) as T;
    const label = state.movie?.title || state.movie?.id || "selected movie";
    const votable = state.movie !== null && isVotable(state.movie);
    const details = get<HTMLButtonElement>("rail-details");
    const dec = get<HTMLButtonElement>("rail-vote-dec");
    const inc = get<HTMLButtonElement>("rail-vote-inc");
    const remove = get<HTMLButtonElement>("rail-remove");
    const clear = get<HTMLButtonElement>("clear-all");
    const add = get<HTMLButtonElement>("add-movies");
    const count = get<HTMLElement>("rail-vote-count");

    details.disabled = state.movie === null;
    details.setAttribute("aria-label", state.movie ? `Details for ${label}` : "Details");
    dec.disabled = !(votable && state.votes > 0);
    dec.setAttribute("aria-label", `Remove a vote from ${label}`);
    inc.disabled = !votable;
    inc.setAttribute("aria-disabled", votable && state.canAddVote ? "false" : "true");
    inc.setAttribute("aria-label", `Add a vote to ${label}`);
    remove.disabled = state.movie === null;
    remove.setAttribute("aria-label", state.movie ? `Remove ${label} from the shortlist` : "Remove selected movie");
    clear.disabled = !state.canClear;
    add.disabled = !state.canAdd;
    add.setAttribute("aria-label", state.canAdd ? "Add movies" : "Add movies, board full");
    add.title = state.canAdd ? "Add movies" : "Board is full";
    count.textContent = String(state.votes);
  }
}
