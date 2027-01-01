import { POSTER_FALLBACK, posterPixelSizes, tmdbPosterSrcset } from "../lib/poster";
import type { Movie } from "../lib/types";
import { el, replaceContent } from "./dom";

export interface CardContext {
  rank: number;
  boardSize: number;
  /** This movie's votes over the largest allocation on the board (0 to 1). */
  share: number;
  votes: number;
  canAddVote: boolean;
  baseUrl: string;
}

export const detailsUrl = (baseUrl: string, id: string): string => `${baseUrl}movie/?id=${encodeURIComponent(id)}`;
function setPoster(doc: Document, wrap: HTMLElement, movie: Movie): void {
  if (movie.status === "loading") {
    if (!wrap.querySelector(".menu__poster-skeleton")) {
      const skeleton = el(doc, "div", "menu__poster-skeleton");
      skeleton.setAttribute("aria-hidden", "true");
      replaceContent(wrap, skeleton);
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
      img!.removeAttribute("srcset");
      img!.removeAttribute("sizes");
    });
    replaceContent(wrap, img);
  }
  const wanted = movie.posterUrl || POSTER_FALLBACK;
  if (img.getAttribute("src") !== wanted) {
    img.classList.remove("menu__poster--fallback");
    img.src = wanted;
  }
  if (movie.source === "tmdb") {
    const srcset = tmdbPosterSrcset(wanted);
    if (srcset) {
      const cssWidth = Number.parseFloat(doc.documentElement.style.getPropertyValue("--card-width"));
      img.setAttribute("srcset", srcset);
      img.setAttribute("sizes", posterPixelSizes(Number.isFinite(cssWidth) ? cssWidth : undefined));
    } else {
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
    }
  } else {
    img.removeAttribute("srcset");
    img.removeAttribute("sizes");
  }
  img.alt = "";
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
  const selected = li.getAttribute("aria-selected") === "true";
  const title = movie.status === "loading"
    ? "Loading"
    : movie.title || (movie.status === "error" ? "Unavailable" : "—");
  const rating = movie.source === "tmdb" ? movie.rating : null;
  const scoreText = rating !== null
    ? `TMDB ${rating.toFixed(1)}`
    : "No score";
  const accessibleScore = rating !== null
    ? `TMDB score ${rating.toFixed(1)}`
    : "No score";
  const yearText = movie.year !== null ? String(movie.year) : "No year";
  const slotText = selected ? `${ctx.rank} SELECTED` : String(ctx.rank);
  const visibleLabel = `${slotText} ${title} ${scoreText} ${yearText}`;
  li.dataset.id = movie.id;
  li.dataset.votes = String(ctx.votes);
  li.setAttribute("role", "option");
  li.tabIndex = 0;
  li.setAttribute(
    "aria-label",
    `${visibleLabel}. Slot ${ctx.rank} of ${ctx.boardSize}, ${title}, ${yearText}, ${accessibleScore}`,
  );

  setPoster(doc, q(".menu__poster-wrap"), movie);
  q(".menu__title").textContent = title === "Loading" ? "Loading…" : title;
  const slot = q(".menu__slot");
  slot.textContent = slotText;
  slot.setAttribute("aria-hidden", "true");

  const badges = q(".menu__badges");
  badges.setAttribute("aria-hidden", "true");
  q(".badge--year").textContent = yearText;
  const score = q(".badge--score");
  score.hidden = false;
  score.textContent = scoreText;
}
