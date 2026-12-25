# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro static site written in TypeScript (strict), with framework-free TypeScript client scripts bundled by Astro. No UI framework and no backend. Pure domain logic lives in `src/lib/`, markup in `src/components/`, `src/layouts/`, and `src/pages/`, DOM controllers in `src/scripts/`, and styles in `src/styles/`. Tests run on Vitest at three levels: `tests/unit/`, `tests/integration/` (Astro Container API, jsdom, MSW), and `tests/a11y/` (Playwright Chromium, axe-core). The package manager is pnpm.

## Users

Friends and housemates picking what to watch on movie night. They land on one page, build a shortlist from IMDb links, open a movie's details, and vote. The crowd's ranking tells them which movie wins the night. Casual, fun, social tone.

## Product Purpose

A single-page board where visitors build a 9-movie shortlist from IMDb links, vote in private with a vote budget, and reveal the winner on demand. Browsing matters as much as voting: each movie card shows the poster, title, year, score, and links, and a details page makes the case for each film.

## Positioning

A crowd-ranked shortlist where the poster, title, year, and score make the browsing itself the case for each film. The page fetches metadata at runtime, TMDB first and IMDb's suggestion endpoint through the fixed `proxy.cors.dev` CORS transport as the fallback, so the shortlist is live and the host stays a free static one.

## Operating Context

- Static pages served from GitHub Pages at `https://leandjb.github.io/movies-selector/`, with no server code. Compose provides a dev, test, and preview environment only.
- Votes, the vote budget, the board, and the remembered gist username persist per browser in `localStorage` (`movieVotes.v1`, `shortlistBoard.v1`, `gistUser.v1`). Boards saved by earlier versions load unchanged. There are no accounts and no server round-trip.
- Data sources: TMDB through the owner's v3 API key (public by design, injected at build time from `PUBLIC_TMDB_API_KEY`), resolved from the IMDb title id; IMDb's suggestion endpoint through `proxy.cors.dev` (title, year, poster, no score); the GitHub Gists API for imports. Keyless builds skip TMDB and use the same fixed IMDb transport. The transport omits browser credentials and the TMDB credential, accepts no visitor-selected upstream host, and cannot replace honest placeholder data when it fails.
- Every page carries the TMDB logo and the notice "This product uses the TMDB API but is not endorsed or certified by TMDB", and credits IMDb as the fallback source while identifying `cors.dev` as the CORS transport.
- The grid stays in insertion order; the winner is decided on reveal via vote tally.

## Capabilities and Constraints

- Movie cards show: poster, title, year, TMDB score (when TMDB resolved the title), and IMDb, TMDB, and Details links.
- A details page at `movie/?id=tt…` shows a TMDB section (backdrop, overview, genres, runtime, score, top cast, trailer link) and an IMDb section, for any IMDb title id.
- A vote budget (1 to 99, default 10) is allocated across loaded movies; the navbar pill counts the votes still missing; the winner is revealed on demand, with ties broken by order added.
- Import by IMDb or TMDB title link (locale-prefixed links accepted; a TMDB link resolves to its IMDb id and needs the TMDB key), by gist URL or ID, or by GitHub username with a picklist.
- The board holds at most 9 movies. Fetching is bounded: a small concurrency window, paced starts, in-flight dedup and a session cache, `Retry-After` honored on 429, and at most four requests per movie.
- Interactive behavior is bundled TypeScript with no framework; the only runtime network targets are TMDB, IMDb, and GitHub.
- WCAG 2.2 AA conformance is proven automatically (axe-core plus pixel-sampled contrast over the gradient and glass).

## Brand Commitments

No pre-existing brand, name, or assets. Established tone: casual, fun, social, a page for a group settling the movie-night debate.

Visual direction pinned by the owner: **an orange vertical gradient that darkens toward dark orange at the bottom, with liquid-glass panes** carrying all content (symmetric borders and radii, grid and flex layouts, one gold accent). The status of the night lives in a glass navbar (board count, missing-votes pill, reveal) and feedback arrives as transient toasts. This replaces the earlier ember-glass look and is the standing look. Do not re-roll or restyle without a new explicit instruction. `DESIGN.md` documents it.

## Evidence on Hand

- The board is built live from IMDb links; posters, titles, years, and scores are fetched at runtime and cached per session.
- No testimonials, press, user data, or imagery beyond the poster URLs. Future work must not fabricate any of these.

## Product Principles

1. Browsing is the pitch. Posters, titles, years, and scores must carry the case for each movie.
2. The ranking is the point. Voting is quick and private, and the winner is revealed on demand.
3. No friction. No accounts, no sign-up, no server; open the page and vote.
4. Honest data. Metadata is fetched live from TMDB and IMDb; never fake titles, years, scores, or posters.
5. Free and static. The site deploys to GitHub Pages at no cost, and the build must work without any secret.

## Accessibility & Inclusion

Every control is keyboard-operable with a visible focus indicator; modals trap focus, close on Escape, and return focus to their trigger. Text and interactive states meet WCAG 2.2 AA contrast over the gradient and glass, with an opaque fallback for browsers without backdrop filters and for reduced transparency. Entrance and celebration animations are removed under reduced motion. All of this is enforced by automated tests before shipping.
