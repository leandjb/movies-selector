# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro static site written in TypeScript (strict), with framework-free TypeScript client scripts bundled by Astro. No UI framework and no backend. Pure domain logic lives in `src/lib/`, markup in `src/components/`, `src/layouts/`, and `src/pages/`, DOM controllers in `src/scripts/`, and styles in `src/styles/`. Tests run on Vitest at five levels: `tests/unit/`, `tests/integration/` (Astro Container API, jsdom, MSW), `tests/a11y/` (Playwright Chromium, axe-core), hermetic end-to-end (`tests/e2e/`), and live smoke (`tests/e2e-live/`). The package manager is pnpm.

## Users

Friends and housemates picking what to watch on movie night. They land on one page, build a shortlist from IMDb links, open a movie's details, and vote. The crowd's ranking tells them which movie wins the night. Casual, fun, social tone.

## Product Purpose

A single-page, one-board UI where visitors build a 9-movie shortlist from IMDb links, vote in private with a vote budget, and reveal the winner on demand. Browsing matters as much as voting: each movie card shows the poster, title, year, score, and links, while a full Details side panel on PC and TV or the same Details surface on a card back in portrait makes the case for each film.

## Positioning

A crowd-ranked shortlist where the poster, title, year, and score make the browsing itself the case for each film. The page fetches metadata at runtime, TMDB first and IMDb's suggestion endpoint through the fixed `proxy.cors.dev` CORS transport as the fallback, so the shortlist is live and the host stays a free static one.

## Operating Context

- The minimum supported browser engine is Chromium 79, identified by LG for webOS TV 6.x as `Chrome/79.0.3945.79`; engines older than Chromium 79 are not supported.
- Static pages served from GitHub Pages at `https://leandjb.github.io/movies-selector/`, with no server code. Compose provides a dev, test, and preview environment only.
- Votes, the vote budget, the board, the remembered gist username, and the one-time seed marker persist per browser in `localStorage` (`movieVotes.v1`, `shortlistBoard.v1`, `gistUser.v1`, `shortlistSeed.v1`). Boards saved by earlier versions load unchanged. There are no accounts and no server round-trip.
- Data sources: TMDB through the owner's v3 API key (public by design, injected at build time from `PUBLIC_TMDB_API_KEY`), resolved from the IMDb title id; IMDb's suggestion endpoint through `proxy.cors.dev` (title, year, poster, no score); the GitHub Gists API for imports. Keyless builds skip TMDB and use the same fixed IMDb transport. The transport omits browser credentials and the TMDB credential, accepts no visitor-selected upstream host, and cannot replace honest placeholder data when it fails.
- Page metadata credits TMDB and IMDb as data sources and identifies `cors.dev` as the CORS transport. TMDB-enabled Watch surfaces carry the required TMDB notice with the JustWatch provider-source credit; keyless builds omit that visible plate.
- The grid stays in insertion order; the winner is decided on reveal via vote tally.

## Capabilities and Constraints

- Movie cards show the full `2 / 3` poster, title, year, and TMDB score (when TMDB resolved the title). PC and TV use a height-derived horizontal carousel. Portrait phones, tablets, and rotated monitors use one centered, snapping vertical feed with a column no wider than 520px; the centered card is selected.
- A full Details surface on the board SHALL use exactly two tabs: Watch and About. On PC and TV it is a selector-independent side panel in separate right-side columns; in portrait it flips onto the back of the selected card at the card's own size. It shows watch availability and country/provider state in Watch and overview, facts, cast, IMDb, TMDB, and source links in About. It SHALL scroll only its active body, and the legacy `movie/?id=tt…` route is a redirect-only legacy route into the board.
- Landscape viewports at most 500px tall SHALL show "Turn your phone upright to use the board." and SHALL withhold board actions. Rotation back to portrait SHALL preserve votes, selection, and an open card back.
- In portrait, the top bar SHALL hold Clear all, Voters, and readiness or Show winner; the bottom bar SHALL hold Add movies, Details, and the vote stepper. Every control SHALL be at least 48px. Remove from board SHALL be a separate red action on the card back, not in either bar.
- The board SHALL NOT render a visible footer. Source, author, and copyright attribution SHALL remain in `<head>` metadata or structured data, with a Source action available for source details.
- Controls SHALL use one squircle-inspired shape recipe with an approved rounded fallback. Every interactive focus surface SHALL keep a complete gold indicator visible on all four sides, with a contrasting separation layer and reserved gutter.
- On first load, the board SHALL assign spatial focus after the board state is known without pointer input. A populated board SHALL focus the selected or first card; an empty board SHALL focus Add movies.
- The Add dialog SHALL route standardized keyboard keys and LG WebOS remote keys through one deterministic flow: arrows 37/38/39/40, Enter 13, and Back 461. The flow SHALL preserve text editing, traverse results, return one level, close at the root, and restore focus without changing board state accidentally.
- Add dialog headings and choice labels SHALL use transparent text surfaces. Only the outer modal pane MAY use the approved opaque fallback when backdrop filters are unavailable; headings and choices SHALL NOT create nested opaque panes.
- A vote budget (1 to 16, default 4) is controlled directly in the top bar and allocated across loaded movies; a fixed readiness slot counts the votes still missing and becomes the reveal action at full allocation, with ties broken by order added.
- The winner dialog SHALL show one complete `2 / 3` winning poster, title, year, vote count, share, and every tallied movie in ranked order. PC and TV SHALL place the winning feature side by side with the ranked summary; portrait and narrow viewports SHALL stack the same nodes. Its fixed header SHALL keep Close visible while one result body scrolls, and Close, Enter, Escape, Back, and the backdrop SHALL cancel the dialog and return focus to Show winner.
- Import by IMDb or TMDB title link (locale-prefixed links accepted; a TMDB link resolves to its IMDb id and needs the TMDB key), by gist URL or ID, or by GitHub username with a picklist.
- The board holds at most 9 movies. Fetching is bounded: a small concurrency window, paced starts, in-flight dedup and a session cache, `Retry-After` honored on 429, and at most four requests per movie.
- The one global request coordination policy owns metadata, title search, Details, regions, providers, imports, and direct title resolution. Interactive actions have priority with bounded background aging; stale search, movie, tab, country, and provider work is canceled or invalidated. Timeout, retry, pacing, cache, and concurrency remain under one central policy.
- A genuine first visit starts with a seeded Star Wars prequel trilogy: Episode I, Episode II, and Episode III. An existing board or explicit Clear/Remove state is not reseeded.
- Interactive behavior is bundled TypeScript with no framework; the only runtime network targets are TMDB, IMDb, and GitHub.
- WCAG 2.2 AA conformance is proven automatically (axe-core plus pixel-sampled contrast over the gradient and glass).
- Watch availability follows deterministic country priority: a valid saved ISO region, then the deterministic Colombia fallback (`CO`) for a fresh or invalid state. The application makes no browser-locale suggestion or IP/geolocation request and persists only the selected ISO code under `watchRegion.v1`; locale history, IP data, and provider payloads are never persisted.

## Resource-limit policy

The application SHALL enforce one central, strict-TypeScript resource-limit policy for input length, remote response bytes, restored storage, rendered lists, and asynchronous work. Direct-link input SHALL stop at 2,048 characters, Gist text SHALL stop at 64 KiB, one import SHALL process at most 100 title references, Gist discovery SHALL render at most 20 rows per page and cache at most 100 summaries, and remote metadata SHALL stay within 512 KiB.

The board SHALL remain bounded to 9 cards. Restored data SHALL be normalized before parsing or DOM creation, invalid fields SHALL be discarded, and stored vote maps SHALL remain bounded by the board and the 1–16 budget. Network work SHALL use at most 3 concurrent workers, 10-second request timeouts, one retry per source, and 4 requests per movie. Repeated input SHALL cancel stale work and SHALL NOT allow stale results to update the UI.

## Brand Commitments

No pre-existing brand, name, or assets. Established tone: casual, fun, social, a page for a group settling the movie-night debate.

Visual direction pinned by the owner: **an orange vertical gradient that darkens toward dark orange at the bottom, with liquid-glass panes** carrying all content (symmetric borders and radii, grid and flex layouts, one gold accent). On PC and TV, the status of the night lives in a shared three-region glass top bar and aligned bottom command rail. In portrait, those same controls are rearranged into compact top and bottom bars around a snapping feed. Feedback arrives as transient toasts. This replaces the earlier ember-glass look and is the standing look. Do not re-roll or restyle without a new explicit instruction. `DESIGN.md` documents it.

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

Every control is keyboard-operable with a visible focus indicator; modals trap focus, close on Escape, and return focus to their trigger. Text and interactive states meet WCAG 2.2 AA contrast over the gradient and glass, with an opaque fallback for browsers without backdrop filters and for reduced transparency. Entrance and reveal animations are removed under reduced motion. All of this is enforced by automated tests before shipping.

Portrait feed cards SHALL snap vertically with D-pad and touch input, and tapping the centered card SHALL flip it to Details. Card flips SHALL become a cross-fade under reduced motion. Board actions SHALL remain reachable from the feed boundaries through the top and bottom bars, and Remove from board SHALL remain a card-back action.
