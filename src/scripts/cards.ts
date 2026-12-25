import { tmdbPageUrl } from "../lib/metadata/tmdb";
import { imdbTitleUrl } from "../lib/links";
import { POSTER_FALLBACK } from "../lib/poster";
import type { Movie } from "../lib/types";
import { isVotable } from "../lib/votes";
import { el } from "./dom";

const ORBIT = 2 * Math.PI * 15.5;

export interface CardContext {
  rank: number;
  /** This movie's votes over the largest allocation on the board (0 to 1). */
  share: number;
  votes: number;
  canAddVote: boolean;
  baseUrl: string;
}

export const detailsUrl = (baseUrl: string, id: string): string => `${baseUrl}movie/?id=${encodeURIComponent(id)}`;
const labelOf = (m: Movie): string => m.title || m.id;

function setPoster(doc: Document, wrap: HTMLElement, movie: Movie): void {
  if (movie.status === "loading") {
    if (!wrap.querySelector(".menu__poster-skeleton")) {
      const skeleton = el(doc, "div", "menu__poster-skeleton");
      skeleton.setAttribute("aria-hidden", "true");
      wrap.replaceChildren(skeleton);
    }
    return;
  }
  let img = wrap.querySelector<HTMLImageElement>("img");
  if (!img) {
    img = el(doc, "img", "menu__poster");
    img.loading = "lazy";
    img.addEventListener("error", () => {
      img!.classList.add("menu__poster--fallback");
      if (img!.getAttribute("src") !== POSTER_FALLBACK) img!.src = POSTER_FALLBACK;
    });
    wrap.replaceChildren(img);
  }
  const wanted = movie.posterUrl || POSTER_FALLBACK;
  if (img.getAttribute("src") !== wanted) {
    img.classList.remove("menu__poster--fallback");
    img.src = wanted;
  }
  img.alt = `${movie.title || "Movie"} poster`;
}

/** Creates a card from the page's `<template>` and fills it. */
export function createCard(doc: Document, movie: Movie, ctx: CardContext): HTMLElement {
  const template = doc.getElementById("movie-card-template") as HTMLTemplateElement | null;
  const li = template?.content.firstElementChild?.cloneNode(true) as HTMLElement | undefined;
  if (!li) throw new Error("Missing #movie-card-template");
  fillCard(doc, li, movie, ctx);
  return li;
}

/** Updates a card in place from a movie and its vote context, leaving unchanged nodes untouched. */
export function fillCard(doc: Document, li: HTMLElement, movie: Movie, ctx: CardContext): void {
  const q = <T extends HTMLElement>(sel: string) => li.querySelector<T>(sel)!;
  const label = labelOf(movie);
  li.dataset.id = movie.id;

  const remove = q<HTMLButtonElement>(".menu__remove");
  remove.dataset.remove = movie.id;
  remove.setAttribute("aria-label", `Remove ${label} from the shortlist`);
  q(".menu__rank").textContent = String(ctx.rank);

  setPoster(doc, q(".menu__poster-wrap"), movie);
  q(".menu__title").textContent =
    movie.status === "loading" ? "Loading…" : movie.title || (movie.status === "error" ? "Unavailable" : "—");
  q(".badge--year").textContent = movie.year !== null ? String(movie.year) : "—";

  const score = q(".badge--score");
  const showScore = movie.source === "tmdb" && movie.rating !== null;
  score.hidden = !showScore;
  if (showScore) {
    score.replaceChildren(el(doc, "span", "sr-only", "TMDB score "), doc.createTextNode(movie.rating!.toFixed(1)));
  }

  const imdb = q<HTMLAnchorElement>(".badge--imdb");
  imdb.href = imdbTitleUrl(movie.id);
  imdb.setAttribute("aria-label", `${label} on IMDb`);
  const tmdb = q<HTMLAnchorElement>(".badge--tmdb");
  const showTmdb = movie.source === "tmdb" && movie.tmdbId !== undefined && movie.mediaType !== undefined;
  tmdb.hidden = !showTmdb;
  if (showTmdb) {
    tmdb.href = tmdbPageUrl(movie.mediaType!, movie.tmdbId!);
    tmdb.setAttribute("aria-label", `${label} on TMDB`);
  }
  const details = q<HTMLAnchorElement>(".badge--details");
  details.href = detailsUrl(ctx.baseUrl, movie.id);
  details.setAttribute("aria-label", `Details for ${label}`);

  const votable = isVotable(movie);
  const dec = q<HTMLButtonElement>(".vote__btn--dec");
  const inc = q<HTMLButtonElement>(".vote__btn--inc");
  dec.dataset.vote = movie.id;
  inc.dataset.vote = movie.id;
  dec.setAttribute("aria-label", `Remove a vote from ${label}`);
  inc.setAttribute("aria-label", `Add a vote to ${label}`);
  dec.disabled = !(votable && ctx.votes > 0);
  inc.disabled = !(votable && ctx.canAddVote);
  q(".vote__score").textContent = String(ctx.votes);
  q(".counter__arc").setAttribute("stroke-dasharray", `${(ctx.share * ORBIT).toFixed(1)} ${ORBIT.toFixed(1)}`);
}
