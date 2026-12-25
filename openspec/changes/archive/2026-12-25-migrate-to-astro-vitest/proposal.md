# Proposal

## Why

The page is a hand-wired vanilla app: a 894-line DOM controller, UMD modules attached to `window`, and 206 Jest tests across 15 files. A large share of those tests cover a proxy-retry pipeline that exists only to work around a weak data source. IMDb's unofficial suggestion endpoint and the shared keyless CORS proxies throttle after roughly 30 requests per session, and they provide no score. The project needs a reliable primary data source (TMDB, through the owner's developer account), real per-movie detail pages, a component architecture that can grow, a typed and leaner test suite, and free hosting on GitHub Pages. The visual direction also changes on explicit instruction from the owner: an orange vertical gradient with liquid-glass panes.

## What Changes

- **BREAKING (tooling)**: Replace the vanilla `index.html` + `src/*.js` app with an Astro static site written in TypeScript (strict). Interactive behavior ships as bundled, framework-free TypeScript client scripts. The DOM contract (element ids and accessible names) is preserved.
- **BREAKING (tooling)**: Replace Jest with Vitest. Every test is rewritten in TypeScript with Arrange-Act-Assert structure and organized into three levels: `unit`, `integration`, and `a11y`. Redundant and obsolete tests, including every proxy-rotation and proxy-retry test, are deleted.
- **TMDB first, IMDb second**: Card details (poster, title, year, score) come from TMDB, resolved from the IMDb title id. When TMDB has no match or fails, the page falls back to IMDb's suggestion endpoint, fetched directly (title, year, poster, no score). The CORS-proxy chain is removed.
- **Movie details page**: A new `movie/?id=tt…` route shows a TMDB section (backdrop, overview, genres, runtime, score, cast, trailer link) and an IMDb section (title, year, poster, IMDb link). It works for any IMDb id on static hosting.
- **Visual theme**: The background becomes an orange vertical gradient that darkens to dark orange at the bottom. All content sits in liquid-glass panes with symmetric borders and radii, laid out with grid or flex. Contrast MUST meet WCAG 2.2 AA, verified automatically with axe-core plus pixel-sampled contrast for the gradient and glass backgrounds that axe cannot compute. `DESIGN.md` and `.impeccable/design.json` are regenerated.
- **Session compatibility**: Boards, votes, budget, and the remembered gist username saved by the current version (`shortlistBoard.v1`, `movieVotes.v1`, `gistUser.v1`) MUST load unchanged in the Astro version, with tests that prove it.
- **Deployment**: A GitHub Actions workflow builds the site and deploys it to GitHub Pages at `https://leandjb.github.io/movies-selector/` at no cost. The TMDB key is injected from a repository secret at build time.
- **Environment**: The Compose services from `add-docker-compose-environment` are retargeted. `dev` runs the Astro dev server, `test` runs all three Vitest levels with Chromium installed, and `preview` serves the built `dist/`.
- **Docs**: `README.md`, `PRODUCT.md`, and `AGENTS.md` are updated for the new stack.

## Capabilities

### New Capabilities

- `movie-details`: The per-movie details page: route, TMDB and IMDb sections, loading/failure states, and navigation to and from the board.
- `visual-theme`: The orange vertical gradient ground, the liquid-glass pane treatment, symmetric borders, layout symmetry, and the no-backdrop-filter fallback.
- `accessibility`: The automated WCAG 2.2 AA conformance contract, covering axe-core audits, gradient and glass contrast, keyboard operation, and reduced-motion/transparency preferences.
- `static-deployment`: Free GitHub Pages hosting: build-and-deploy pipeline, base path, secret handling, and data-source attribution.

### Modified Capabilities

- `metadata-fetch`: The direct-suggestion-then-proxy, proxy-aware queue, and proxy-aware rate-limit requirements are removed and replaced by proxy-free equivalents. New requirements cover TMDB-first resolution with a direct IMDb fallback, score normalization, and keyless builds.
- `shortlist-import`: Cards hydrate from TMDB (adding a score) with an IMDb fallback. The badge row gains the score, a TMDB link, and a details link. Board persistence gains backward compatibility with boards saved by the previous version.
- `voting`: Vote persistence gains backward compatibility with votes and budgets saved by the previous version, and enrichment of legacy movies MUST NOT free their votes.

## Impact

- **Removed**: `index.html`, `styles.css`, `src/*.js`, `tests/**/*.test.js`, `tests/helpers/app-harness.js`, Jest and its jsdom environment.
- **Added**: `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `src/pages/`, `src/components/`, `src/layouts/`, `src/lib/`, `src/scripts/`, `src/styles/`, `public/`, `tests/{unit,integration,a11y}/**/*.test.ts`, `.env.example`, `.github/workflows/deploy.yml`.
- **Dependencies** (exact versions pinned at install): `astro`, `typescript`, `@astrojs/check`, `vitest`, `@vitest/coverage-v8`, `jsdom`, `msw`, `playwright`, `@axe-core/playwright`.
- **External services**: TMDB API v3 (owner's developer key, exposed to the browser per design D3), IMDb suggestion endpoint, GitHub Gists API (unchanged).
- **Depends on**: `add-agents-guide` and `add-docker-compose-environment`. Both MUST be applied before this change.
- **Hosting**: GitHub Pages (repository MUST be public on a free plan).
