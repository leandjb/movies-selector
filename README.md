# The Shortlist

A single-page movie-night voting board. Paste IMDb or TMDB links (or import a `.txt`
GitHub gist of links), set a vote budget, cast your votes in private, then
reveal the winner on demand. No server, no accounts: everything stays in your
browser.

The active architecture is a one-board UI with an in-place Details side panel on
PC and TV, plus a portrait feed whose centered card flips to that same Details
surface on its back. Short landscape phone viewports show an upright-device
instruction instead of compressing the board. The implementation uses a
legacy-route redirect for old `/movie/` URLs rather than a second rendered movie
page.

It is an [Astro](https://astro.build) static site written in strict TypeScript,
with an orange vertical gradient and liquid-glass panes. Movie data comes from
**TMDB first** (title, year, poster, score, and a details page with cast and
trailer), with **IMDb's suggestion endpoint via the fixed `proxy.cors.dev` CORS
transport** as the fallback. Votes, the
board, your gist username, and the one-time seed marker persist in `localStorage`.
The site is published
to GitHub Pages at <https://leandjb.github.io/movies-selector/>.

This product uses the TMDB API but is not endorsed or certified by TMDB.

Automated contributors: start with [`AGENTS.md`](AGENTS.md).

## Browser support

The minimum supported browser engine is Chromium 79, the engine LG identifies for
webOS TV 6.x as `Chrome/79.0.3945.79`. Engines older than Chromium 79 are not
supported.

## Quick start

This repo uses pnpm. The exact Node and Corepack versions are pinned in
`.node-version` and `scripts/toolchain.env`. Bootstrap pnpm with the repository
script; do not use npm or npx.

```bash
scripts/bootstrap-toolchain.sh
pnpm install --frozen-lockfile
cp .env.example .env          # then put your TMDB v3 API key after the = sign (optional)
pnpm exec astro check         # type-check the site
pnpm build                    # build the static site into dist/
pnpm test:unit                # Node-only unit suite
pnpm test:integration         # Node-only integration suite
pnpm test:toolchain           # AAA, Docker-guard, and toolchain-pin smoke suite
docker compose run --rm browser-test  # containerized Chromium suite
```

`pnpm dev` starts the dev server on <http://localhost:4321/movies-selector/> and
keeps running until you stop it.

### TMDB key

TMDB cards and TMDB links need a free TMDB **v3 API key**: the 32-character
hexadecimal "API Key" in your TMDB account settings. Do not use the long "API
Read Access Token" (the v4 token that starts with `eyJ`): it is not accepted, the
build stays keyless, and a warning in the build or dev-server log says so. The
key is public by design (it is inlined into the bundle), so use only the
read-only v3 key.

| Where | How the key is supplied |
| --- | --- |
| Local (`pnpm dev`, `pnpm build`) | `PUBLIC_TMDB_API_KEY` in an untracked `.env` (copy `.env.example`) |
| Docker (`dev` service) | the same `.env`, or `PUBLIC_TMDB_API_KEY` exported in your shell; `preview` and `test` never receive it |
| GitHub Actions | the `TMDB_API_KEY` repository secret, mapped to `PUBLIC_TMDB_API_KEY` in the production build job only |

A misspelled variable (`PUBLIC_TMBD_API_KEY`) is detected and warned about.
Without a valid key the build is **keyless**: TMDB is skipped, every card
resolves from IMDb through `proxy.cors.dev` (no score, no TMDB link), and a pasted
TMDB link is rejected with a message saying it needs a TMDB key. The TMDB credential
is never included in IMDb transport requests; transport requests omit browser
credentials and use only the fixed IMDb upstream allowlist. `.env` is ignored by git
and by Docker build contexts; the key is never committed. If both metadata sources
fail, cards keep honest placeholder values instead of fabricated data.

### Adding movies

Paste an IMDb title link or a TMDB title link (`themoviedb.org/movie/<id>` or
`/tv/<id>`, with optional locale, slug, and query string) into the input, a
`.txt` gist, or the gist picklist. A TMDB link resolves to the title's IMDb id
(one request), so both link kinds name the same card. A title that has no IMDb
id cannot be added. Legacy Details links open the board side panel:
`/movie/?id=tt0111161` or `/movie/?tmdb=movie-278&details=1`.
The compatibility page is redirect-only; it contains no second Details UI.
Inside the board, Details uses three D-pad-equivalent focus levels: active tab,
active body, and visible enabled body controls. Down enters the body or first
control, Up at the top of a body or Left/Right returns to the tab, and Up/Down
scrolls About or traverses Watch and About controls. Back or Escape moves up
one level until the tab, where one more closes Details and restores the latest
selected card. An open country selector closes first and returns to its control.
On portrait phones and tablets, the centered card is selected in a vertical
snapping feed; Enter or a centered tap flips it to Details, and a peeking tap only
centers that card.

The Add dialog also offers TMDB title search for movie or series names. A
search is 2–60 characters, is submitted explicitly, and returns at most eight
ranked movie/TV candidates. Each candidate keeps a TMDB media type and id,
title, optional year, poster, and score. Selecting a candidate resolves its
TMDB external IMDb id before the existing duplicate, nine-card, storage, and
hydration pipeline runs. Search is unavailable in keyless builds and never
creates a board card without a usable IMDb identity.

On first load, the board establishes focus without pointer input: the selected
or first card on a populated board, or `Add movies` on an empty board. The Add
flow accepts standard keys and LG WebOS remote codes for arrows (37–40), Enter
(13), and Back (461) through the same deterministic transitions. Add dialog
headings and choice labels remain transparent; only the outer modal pane uses an
opaque fallback when backdrop filters are unavailable. Details uses
selector-independent, separate right-side columns so the carousel and panel
remain non-overlapping in supported browsers.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Astro dev server on port 4321 |
| `pnpm build` | static build into `dist/` |
| `pnpm preview` | serve the built `dist/` |
| `pnpm test` | unit and integration levels |
| `pnpm test:unit` | pure modules, token contrast, AAA and spec-coverage guards, build checks |
| `pnpm test:integration` | pages rendered with the Astro Container API, driven in jsdom with MSW |
| `pnpm test:toolchain` | AAA, Docker-only guard, and pinned-toolchain smoke checks |
| `docker compose run --rm browser-test` | Chromium accessibility suite in the pinned browser image |
| `docker compose run --rm e2e` | hermetic end-to-end journeys in Chromium, Firefox, and WebKit |
| `docker compose run --rm e2e-legacy` | hermetic end-to-end journeys in Chromium 79 |
| `docker compose run --rm e2e-live` | live smoke journeys against the published site |
| `docker compose run --rm e2e-record` | record and sanitize real-service fixtures |
| `pnpm test:compose` | Compose smoke suite (needs Docker; excluded from `pnpm test`) |
| `pnpm test:maintenance` | requirement coverage plus normalized Docker artifact consumer audit |
| `docker compose down --remove-orphans --volumes --rmi local` | remove only this project's Compose resources |
| `pnpm exec astro check` | TypeScript and Astro diagnostics |
| `pnpm exec impeccable detect dist` | design detector over the build |

Chromium-backed, end-to-end, live smoke, and fixture-recording tests run only in
the documented Docker Compose services. They are excluded from `pnpm test`.
Host browser and Playwright browser installation are not required or
supported.

## Docker Compose

Docker Compose is a development, test, and preview environment only; GitHub
Pages remains the host. The only host requirement is Docker Engine with Compose
v2: no host Node.js, pnpm, or `node_modules`. The images use the exact Node and
Corepack pins, activate the pnpm version from `package.json`, and install
dependencies from the frozen lockfile through the same bootstrap script.

```bash
# Astro dev server on the working tree (edits show on the next request)
docker compose up dev

# run unit and integration suites in the pinned Node toolchain; exits with the suite status
docker compose run --rm test

# run Chromium-backed accessibility tests in the pinned Playwright image
docker compose run --rm browser-test

# run hermetic journeys in Chromium, Firefox, and WebKit
docker compose run --rm e2e

# run hermetic journeys in Chromium 79
docker compose run --rm e2e-legacy

# run live smoke journeys against the published GitHub Pages site
docker compose run --rm e2e-live

# record sanitized hermetic fixtures from real services
docker compose run --rm e2e-record

# serve an immutable, production-like image once it is healthy
docker compose up -d --wait preview

# remove only this project's stopped containers, volumes, and local images
docker compose down --remove-orphans --volumes --rmi local
```

| Variable | Default | Effect |
| --- | --- | --- |
| `DEV_PORT` | `4321` | host port for `dev` (bound to `127.0.0.1`) |
| `PREVIEW_PORT` | `8080` | host port for `preview` (the site is under `/movies-selector/`) |

`dev` receives `PUBLIC_TMDB_API_KEY` from your shell or from the local `.env`,
so it can run with TMDB. The `preview` image is built **without** a key, so it
contains no secret and runs keyless.

## Deployment

A push to `main` runs `.github/workflows/ci.yml`: workflow lint, unit and
integration tests, the accessibility suite in the Playwright image, and the
Compose smoke suite. Only when every job passes, the `build` job runs
`pnpm build` with `PUBLIC_TMDB_API_KEY` taken from the `TMDB_API_KEY` secret and
`deploy` publishes `dist/` to GitHub Pages. One-time repository settings:
public repository, Settings → Pages → Source "GitHub Actions", and the
`TMDB_API_KEY` secret.

## Project layout

```
.
├── astro.config.mjs        # static output, site and base path, trailing slash
├── src/
│   ├── pages/              # index.astro (board), movie/index.astro (legacy redirect)
│   ├── layouts/            # BaseLayout: head, navbar, and shared page shell
│   ├── components/         # Navbar, Hero, BudgetControl, AddLinkForm, GistImport, Board,
│   │                       # BoardShell, CommandRail, DetailsPanel, MovieCard,
│   │                       # WinnerModal, ClearModal, and ToastRegion
│   ├── lib/                # pure, DOM-free logic (links, board, votes, winner, queue,
│   │   └── metadata/       # storage, gist, topbar, limits, request coordinator, watch and TMDB/IMDb clients
│   ├── scripts/            # board, panel, search, watch, and command DOM controllers
│   └── styles/             # tokens, glass, layout, components
├── public/                 # favicon and local TMDB/JustWatch attribution assets
├── tests/{unit,integration,a11y,compose}/   # unit, integration, accessibility, and Compose tests
├── tests/{e2e,e2e-live}/                    # hermetic end-to-end and live smoke journeys
├── tests/fixtures/e2e/                       # sanitized recorded network responses
├── DESIGN.md, PRODUCT.md   # design system and product contract
└── openspec/               # specs and change proposals (spec-driven workflow)
```

## Architecture

### Module graph

```mermaid
flowchart LR
  PAGE[index.astro] --> BP[board-page.ts]
  BP --> BOARD[board.ts]
  BP --> VOTES[votes.ts]
  BP --> WIN[winner.ts]
  BP --> Q[queue.ts]
  BP --> RES[metadata/resolve.ts]
  BP --> GIST[gist.ts and gists-list.ts]
  BP --> PANEL[DetailsPanel]
  Q --> COORD[request-coordinator.ts]
  RES --> COORD
  GIST --> COORD
  PANEL --> COORD
  PANEL --> RES
  BOARD --> ST[storage.ts]
  VOTES --> ST
  ST --> LS[(localStorage: shortlistBoard.v1, movieVotes.v1, gistUser.v1)]
  RES -->|find, details| TMDB[(TMDB API v3)]
  RES -->|fallback| IMDB[(IMDb suggestion endpoint)]
  GIST -->|GET| GH[(GitHub Gists API)]
```

### Add and hydrate data flow

```mermaid
sequenceDiagram
  participant U as Visitor
  participant UI as board-page.ts
  participant B as Board
  participant Q as Queue (3 in flight, paced)
  participant R as resolve.ts
  participant T as TMDB
  participant I as IMDb
  U->>UI: paste link or import a gist
  UI->>B: addFromText(text)
  B-->>UI: summary (added, duplicates, invalid, skipped)
  UI->>Q: enqueue(id)
  Q->>R: resolve(id)
  R->>T: GET /3/find/{tt}?external_source=imdb_id
  alt TMDB match (movie or tv)
    T-->>R: title, year, poster, score
  else no match, error, timeout, or keyless build
    R->>P: GET proxy.cors.dev/suggestion/x/{tt}.json
    P->>I: fixed upstream request
    I-->>P: title, year, poster
    P-->>R: IMDb suggestion payload
  end
  R-->>Q: details
  Q-->>UI: hydrate(id, details), the card updates in place
```

A 429 retries the same source once, honoring `Retry-After` (capped at 15 s) or a
jittered backoff. Other failures do not retry, so a movie never costs more than
four requests. IMDb fallback requests use only `proxy.cors.dev`, omit browser
credentials and custom headers, and do not expose the TMDB credential or accept a
visitor-selected upstream host.

The global request coordinator owns metadata, search, Details, regions,
providers, and imports. It enforces the shared concurrency ceiling, gives
interactive work priority with bounded background aging, deduplicates matching
requests, caches successful session values, and invalidates stale tokens.
Timeout, retry, pacing, cache, and queue limits come from `LimitPolicy`.
Watch provider requests use one title-level TMDB snapshot and derive the
selected country from it without repeating the title endpoint. Country changes
cancel or invalidate older title/country generations and keep one persistent
`Name (ISO)` country control.

### Compatibility redirect

The legacy `/movie/` route accepts old `id` or `tmdb` links and redirects under
the configured base path into the board. Details live in the full board side panel,
where About, Watch, and Links load through the same coordinator state and stale
cancellation rules as the selected card. An absent legacy title may show temporary
Details with an Add to board action, but it is not added silently.

A genuine first visit gets a seeded prequel trilogy: Episode I, Episode II, and
Episode III. Existing boards, malformed storage, and explicit Clear/Remove state
prevent reseeding.

## Testing

Every behavior change starts with a failing test (see `AGENTS.md`), every test body
is laid out as Arrange, Act, Assert, and every spec scenario is named by a test
title; `tests/unit/aaa-structure.test.ts` and `tests/unit/spec-coverage.test.ts`
enforce both.

### Test map

| Level | Files | Covers |
| --- | --- | --- |
| unit | `links`, `storage`, `board`, `votes`, `winner`, `queue`, `metadata-*`, `gist*`, `topbar`, `toast`, `config` | every module in `src/lib` (90% line and branch thresholds) |
| unit | `tokens-contrast`, `design-docs` | token contrast at both gradient extremes; `DESIGN.md` and `design.json` match `tokens.css` |
| unit | `base-path`, `no-secrets`, `ci-workflow`, `impeccable-detect`, `agents-guide` | built output under the base path, no committed key, deploy gating, detector, agent guide |
| integration | `dom-contract`, `hydration`, `import`, `voting`, `modals`, `session-compat`, `details-page` | the pages as a visitor uses them, with TMDB, IMDb, and GitHub answered by MSW |
| a11y | `axe`, `contrast`, `theme`, `keyboard` | WCAG 2.2 AA in Chromium over the full state matrix at 1280×800 and 390×844 |
| compose | `compose.smoke` | the Docker environment |

Network is fully mocked in integration (MSW) and a11y (Playwright routes), so the
suite is offline and makes no real request. Boards saved by the previous
vanilla version are committed verbatim under `tests/fixtures/legacy-storage/` and
must keep loading.
