# Design

## Context

Current state (see proposal.md, Why):
- `index.html` (182 lines) and `styles.css` (1592 lines) load nine classic scripts from `src/`. `src/app.js` is an 894-line IIFE controller. The other modules (`board`, `queue`, `imdb`, `gist`, `gists-list`, `winner`, `topbar`, `toast`) are UMD-style and attach to `window`.
- Persistence: `shortlistBoard.v1` (array of `{ id, title, year, rating, posterUrl, status }`), `movieVotes.v1` (`{ budget, byId }`, budget 1-99, default 10), and `gistUser.v1` (string).
- Tests: 206 Jest tests in 15 files. The DOM suites eval the real `app.js` against the real `index.html` body. `tests/api/imdb.api.test.js` and parts of `pipeline.integration.test.js` exist only for the proxy chain.
- Fonts come from Google Fonts (Sora, Archivo). The design system is "Glass Over Embers" (`DESIGN.md`, `.impeccable/design.json`).
- Preceding changes: `add-agents-guide` adds `AGENTS.md` and its guard test. `add-docker-compose-environment` adds `dev`/`test`/`preview` services, a smoke suite under `tests/compose/`, and a `compose` CI job.
- Package versions at planning time: astro 7.5.x, vitest 5.1.x, typescript 7.1.x, playwright 1.66.x, @axe-core/playwright 4.14.x, msw 3.0.x, jsdom 31.x. Exact versions are pinned at install. `astro check` does not support TypeScript 7, so `typescript` is pinned to the 6.0.x line until it does.
- The board is also used on Smart TV browsers (LG webOS), which may lack `backdrop-filter`.

## Goals / Non-Goals

**Goals:**
- Static Astro site on GitHub Pages with the same features, the same DOM contract, and session compatibility.
- TMDB-first metadata with a direct IMDb fallback, and a details page for any IMDb id.
- One Vitest suite in three levels, all TypeScript and AAA, deterministic and offline.

**Non-Goals:**
- A backend, accounts, or shared (cross-device) votes.
- A UI framework (React, Preact, Svelte). Client behavior stays framework-free TypeScript.
- IMDb ratings. Neither free source provides them without scraping.
- Server-side rendering or per-movie prebuilt pages.

## Decisions

### D1: Astro static output with framework-free TypeScript client scripts
`astro.config.mjs`: `output: "static"`, `site: "https://leandjb.github.io"`, `base: "/movies-selector"`, `trailingSlash: "always"`. Components are `.astro` files that render markup at build time. Interactivity lives in TypeScript modules imported from `<script>` tags, which Astro bundles and dedupes.
*Alternatives*: Preact islands, which add a runtime and rewrite the DOM contract; SSR on another host, which is not free on GitHub Pages and is not needed (see D3).

### D2: Source layout separates pure logic from DOM controllers
```
src/
  pages/        index.astro (board), movie/index.astro (details), 404.astro
  layouts/      BaseLayout.astro (head, gradient ground, navbar, footer + attribution)
  components/   Navbar, Hero, BudgetControl, AddLinkForm, GistImport, GistPicklist,
                Board, MovieCard (template), WinnerModal, ClearModal, ToastRegion,
                DetailsTmdb, DetailsImdb, Attribution
  lib/          (pure, no DOM, 100% unit-testable)
    links.ts        IMDb link + id parsing (locale paths, tt 7-10 digits)
    board.ts        board state machine, MAX_CARDS = 9, storage adapter
    votes.ts        budget/allocation rules, trim, prune, strip-unvotable
    winner.ts       tally, tie-break by insertion order
    queue.ts        bounded concurrency, pacing, dedup, session cache
    storage.ts      versioned keys, tolerant parsing of legacy payloads
    metadata/tmdb.ts    find / details clients, score normalization
    metadata/imdb.ts    suggestion client
    metadata/resolve.ts TMDB -> IMDb chain, retry/backoff, request budget
    gist.ts, gists-list.ts
    config.ts       reads PUBLIC_TMDB_API_KEY, exposes `tmdbEnabled`
  scripts/      board-page.ts, details-page.ts (DOM controllers; wire lib to DOM)
  styles/       tokens.css, glass.css, layout.css, components.css
public/         favicon.svg, tmdb-logo.svg
```
Every DOM id in the current contract (`movie-grid`, `show-winner`, `winner-modal`, `clear-modal`, `budget-value`, `budget-progress`, `adder-form`, `gist-import`, `toast-region`, `board-count-chip`, `votes-pill`, `votes-pill-label`, `clear-all`, `board-note`) is preserved.

### D3: TMDB is called from the browser with a public v3 key (owner MAY revisit)
GitHub Pages cannot run server code, and cards must hydrate for links pasted at run time, so the browser calls TMDB directly. The key is the TMDB **v3 API key** (read-only; never the account password or a v4 write session), exposed to the client as `PUBLIC_TMDB_API_KEY`, read from the environment at build time, and inlined into the bundle. TMDB's limit (about 50 requests per second, enforced per caller IP) applies to each visitor separately, far above what a 9-card board needs.
*Risk accepted*: anyone can read the key from the bundle. Worst case, TMDB revokes it and the owner rotates the secret and redeploys. Until then, cards degrade to IMDb (see the `metadata-fetch` spec).
*Alternative kept open*: a free Cloudflare Worker holding the key as a proxy. It would only change `config.ts` and the TMDB base URL, so it MAY be adopted later without spec changes.

### D4: Metadata resolution chain and request budget
```
 IMDb id --> [tmdbEnabled?] --no--------------------------+
               | yes                                      |
               v                                          v
   GET /3/find/{tt}?external_source=imdb_id    GET v3.sg.media-imdb.com/
     movie_results[0] || tv_results[0]           suggestion/x/{tt}.json
               | hit                  | miss/fail        | usable     | fail
               v                      +----------------->|            v
   { source:"tmdb", tmdbId, mediaType,                   |      placeholders
     title, year, posterUrl(w500), rating }              v
                                         { source:"imdb", title, year, posterUrl }
```
- One TMDB request hydrates a card, because `/find` returns title, date, `poster_path`, `vote_average`, and `vote_count`.
- The details page additionally calls `/3/{movie|tv}/{id}?append_to_response=credits,videos` (backdrop `w1280`, cast top 10, first YouTube `Trailer`).
- Each request has a 10s timeout. A 429 retries once, honoring `Retry-After` capped at 15s, otherwise backoff of 1.5s × 2^n + up to 0.5s jitter. Other non-2xx statuses do not retry. The per-movie budget is TMDB 2 + IMDb 2 = **4 requests maximum** (previously 7).
- Queue: concurrency 3, gap 150ms + up to 250ms jitter. Dedup and the session cache are unchanged.
- The key is sent as the `api_key` query parameter, so the request stays a CORS simple request with no preflight.

### D5: Storage compatibility is additive
The keys stay `shortlistBoard.v1`, `movieVotes.v1`, and `gistUser.v1`. The movie shape gains optional fields: `{ id, title, year, rating, posterUrl, status, source?: "tmdb" | "imdb", tmdbId?: number, mediaType?: "movie" | "tv" }`. Older versions ignore the new fields, so a downgrade remains readable. Parsing is tolerant: invalid entries are dropped, unknown fields are ignored, and a JSON parse error yields an empty state for that key only.
Legacy enrichment: a restored `ready` movie with no `source` is enqueued for a TMDB lookup only (no IMDb call). On a hit, `rating`, `tmdbId`, `mediaType`, `source` and a TMDB poster are merged in. On a miss or failure, it is marked `source: "imdb"` so enrichment is not retried, and its status and votes are untouched. Enrichment never routes through the failure path that frees votes.
Compatibility fixtures are verbatim payloads captured from the current version and committed under `tests/fixtures/legacy-storage/`.

### D6: Visual tokens for the orange liquid-glass theme
```
 ground (fixed layer body::before, avoids the backdrop-filter repaint streak bug)
   linear-gradient(180deg, #f97316 0%, #c2410c 55%, #451a03 100%)
 pane (liquid glass)
   background:  linear-gradient(180deg, rgba(28,10,2,.60), rgba(28,10,2,.68))
   backdrop-filter: blur(20px) saturate(160%)
   border: 1px solid rgba(255,237,213,.22)        (all four sides)
   box-shadow: inset 0 1px 0 rgba(255,237,213,.18),   (specular lip)
               inset 0 0 0 1px rgba(255,255,255,.04),
               0 18px 40px rgba(28,10,2,.45)
 fallback (@supports not backdrop-filter, prefers-reduced-transparency)
   background: #3b1606 (opaque)
 text #fff7ed | muted #fed7aa | accent #ffc857 on ink #241300
 radii: card 12px, panel 10px, input 8px, control 6px (same on all corners)
```
Measured during planning: with the minimum tint (alpha .60) composited over `#fb923c` (brighter than the top stop), contrast is text 7.90:1, muted 6.20:1, accent 5.45:1. All AA thresholds pass with margin for the specular lip. Sora and Archivo are self-hosted through `@fontsource/sora` and `@fontsource/archivo`, so the a11y suite renders offline and deterministically. `DESIGN.md` gets a new north star ("Glass Over Orange Dusk") and new tokens. Typography, the motion curve, and the component inventory carry over.

### D7: Vitest with three projects, all TypeScript and AAA
`vitest.config.ts` defines `projects`:
| Project | Environment | Scope |
|---|---|---|
| `unit` | node | `tests/unit/**/*.test.ts`: every `src/lib` module, token-contrast math, AGENTS guide guard, secret scan, AAA lint; a `globalSetup` builds the keyless site once for the build-output tests (base path, impeccable) |
| `integration` | node + a JSDOM per test | `tests/integration/**/*.test.ts`: components rendered with the Astro Container API (Astro components only compile for the server, so the project runs in Node), loaded into a JSDOM window with the controller mounted on that HTML, network intercepted by MSW (TMDB, IMDb, GitHub), localStorage seeded with legacy fixtures |
| `a11y` | node + Playwright Chromium | `tests/a11y/**/*.test.ts`: `globalSetup` runs `astro build` then `astro preview` on a free port; pages are driven with `page.route` fixtures for TMDB/IMDb/image hosts; `@axe-core/playwright` with tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa` |

Scripts: `test` (all projects), `test:unit`, `test:integration`, `test:a11y`, `test:compose`. The compose smoke suite is ported to `tests/compose/*.test.ts` as a fourth, opt-in project excluded from `test`.
**Pixel-sampled contrast** (`accessibility` spec): for each axe `incomplete` color-contrast node, the test sets the node's text to `color: transparent` in the page, screenshots the node's bounding box, computes the darkest and lightest background luminance from the pixels, and asserts the worst-case ratio against the computed text color.
**AAA enforcement**: a unit test parses every `*.test.ts` file and fails when an `it`/`test` body lacks `// Arrange` (MAY be omitted when empty), `// Act`, and `// Assert` in that order.
Coverage: `@vitest/coverage-v8` with thresholds of 90% lines and branches for `src/lib/**`.

### D8: Test inventory, kept vs deleted
| Old suite | Fate |
|---|---|
| `unit/board, winner, queue, gist, gists-list, toast, topbar` | rewritten as `unit/*.test.ts` against `src/lib` (behaviors kept, duplicates merged) |
| `unit/imdb` | split: link parsing goes to `unit/links.test.ts`; normalization goes to `unit/metadata-*.test.ts` |
| `api/imdb.api` | **deleted**: proxy rotation, proxy gateways, and CORS-proxy posture are obsolete. Retry/backoff/budget are re-covered in `unit/metadata-resolve.test.ts` against TMDB |
| `integration/integration`, `integration/pipeline.integration` | replaced by `integration/hydration.test.ts` (TMDB hit, TV hit, IMDb fallback, both fail, keyless build) and `integration/import.test.ts` (paste, gist URL/ID/username, limit, duplicates) |
| `ui/fixture` | replaced by `integration/dom-contract.test.ts` (required ids); paste-button absence guard **deleted** (obsolete) |
| `ui/cards, sections, modals` | replaced by `integration/board-page.test.ts`, `integration/voting.test.ts`, `integration/modals.test.ts` |
| `helpers/app-harness.js` | **deleted**: replaced by `tests/support/render.ts` (Container API) and `tests/support/msw.ts` |
| new | `integration/session-compat.test.ts`, `integration/details-page.test.ts`, `a11y/*.test.ts`, `unit/tokens-contrast.test.ts`, `unit/no-secrets.test.ts`, `unit/base-path.test.ts` |

### D9: Compose retarget
- `dev`: node toolchain image runs `pnpm dev --host 0.0.0.0 --port 4321` (after clearing a stale Astro dev lock left in the tree by a killed container). The working tree is bind-mounted, `node_modules` lives in a named volume, and `.env` is loaded through `env_file` with `required: false`.
- `test`: the test stage adds `pnpm exec playwright install --with-deps chromium` and runs `pnpm test` (all three projects).
- `site` stage: `pnpm build` **without** a TMDB key, then the runtime copies `dist/` under `/movies-selector/`. The `preview` image therefore contains no key, which satisfies the `dev-environment` secret rule, and runs in keyless IMDb-only mode. TMDB previews use `dev`.
- Smoke suite updates: the live-edit test writes its temporary file under `public/`; preview GETs `/movies-selector/`.

### D10: CI and deployment
`.github/workflows/tests.yml` is replaced by `.github/workflows/ci.yml`:
```
 push / pull_request
   +--> unit+integration (node:24 container)  --+
   +--> a11y (mcr.microsoft.com/playwright)   --+--> build (main only, PUBLIC_TMDB_API_KEY
   +--> compose (ubuntu-latest, docker)       --+        from secrets.TMDB_API_KEY)
                                                          |
                                                          v
                                    upload-pages-artifact --> deploy-pages (main only)
```
Permissions are `pages: write` and `id-token: write`, with concurrency group `pages` and `cancel-in-progress: false`. The workflow is linted with actionlint in the unit job.

### D11: Details page routing
`src/pages/movie/index.astro` is a static shell (`/movies-selector/movie/`). `details-page.ts` reads `id` from `URLSearchParams` and validates it with `links.ts` before any request. Card links are built from `import.meta.env.BASE_URL`, and a unit test scans `dist/**/*.html` for root-absolute internal URLs.

## Risks / Trade-offs

- [The public TMDB key gets abused and revoked] → Cards degrade to IMDb automatically. Rotation is a secret update plus redeploy. D3 keeps the Worker option open.
- [The IMDb suggestion endpoint changes or blocks browsers] → It is only a fallback now, so failures show placeholders, never fabricated data.
- [The Astro Container API is still marked experimental] → It is used only in tests behind `tests/support/render.ts`, so an API change touches one file.
- [axe cannot evaluate contrast over gradients or blur] → Pixel-sampled contrast (D7) plus the token-extreme unit test.
- [Large rewrite breaks a behavior that was covered only implicitly] → Every existing spec scenario maps to at least one new test (task group 1). The DOM contract ids are preserved and asserted.
- [Old Smart TV browsers lack backdrop-filter] → An opaque fallback under `@supports`, tested in the a11y project by disabling the feature.

## Migration Plan

1. Land the Vitest toolchain beside Jest, then port the pure modules test-first (Jest keeps guarding the old app meanwhile).
2. Build the Astro pages to the preserved DOM contract with integration tests, then delete the vanilla app and Jest in the same task group that makes them redundant.
3. Ship CI/deploy last. The first `main` push after merge publishes to Pages.
Rollback: revert the merge commit. The storage keys and shapes are backward compatible (D5), so visitors keep their boards and votes in either direction.

## Owner Prerequisites (one-time repository settings, not verification steps)

- Repository visibility is public (required for free GitHub Pages).
- Settings → Pages → Source: "GitHub Actions".
- Repository secret `TMDB_API_KEY` holds the TMDB v3 API key.
