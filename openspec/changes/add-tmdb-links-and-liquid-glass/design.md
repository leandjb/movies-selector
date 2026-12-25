# Design

## Context

See `proposal.md` for motivation. Facts that shape the approach:

- A movie's identity is its IMDb title id (`tt…`). Storage (`movieBoard`, `movieVotes.v1`), voting, duplicate detection, the details page, and the legacy-storage fixtures all key on it. Every add path funnels text through `board.addFromText`, which is synchronous and calls `extractImdbIds`.
- The TMDB client lives in `src/lib/metadata/tmdb.ts` and the resolver in `resolve.ts`. The resolver already owns the timeout, the single 429 retry, and the "no proxy" rule. Lookups run through `createQueue` (concurrency 3, paced).
- `readConfig` trims `PUBLIC_TMDB_API_KEY` and enables TMDB when it is non-empty. The key is sent as the `api_key` query parameter, which only the v3 key supports.
- Panes get their glass from one rule in `glass.css` (`.glass`, `.menu__card`, `.menu__empty`, `.toast`). The ground is a smooth vertical gradient on `body::before`, and the pane tint alpha is 0.60 to 0.68. A blur over a smooth gradient changes nothing visible, and an almost opaque tint hides what little there is. This is the leading hypothesis for "no liquid glass"; the cards' `card-in` animation is a second suspect and is checked by the first failing test.
- Seen against the real TMDB API with the project's key: `/{movie|tv}/{id}/external_ids` returns an `imdb_id` for every title in the author's own TMDB list, including unreleased ones.

## Goals / Non-Goals

**Goals:**
- One link grammar, one add pipeline, two link kinds, with the IMDb id as the single identity.
- A glass upgrade that is provable from rendered pixels, not from reading CSS.
- A credential flow whose failure modes name themselves.

**Non-Goals:**
- Cards keyed by a TMDB id, a v4 bearer-token flow, a key-entry UI, or a server-side proxy for the key.
- Changing the board's storage format, the 9-card limit, the vote budget, or the winner logic.
- A new palette. Only pane tint, backdrop filter, sheen, and the ground's ambient layer change.

## Decisions

### D1. A TMDB link is resolved to an IMDb id before a card exists
`parseTitleRefs(text)` returns the references in order of appearance, each either `{ kind: "imdb", id }` or `{ kind: "tmdb", type, id }`. TMDB references are resolved with `GET /{type}/{id}/external_ids` (one request each) through the existing queue, under a new job kind. The resulting IMDb ids are merged back in their original positions and handed to a new `board.addIds(ids, invalid)`, which holds the duplicate, limit, and storage logic that `addFromText` has today; `addFromText` becomes `parse` plus `addIds` for IMDb-only text, so existing callers and tests keep their behavior.

Alternatives: (a) key cards by a `tmdb:movie:278` id. Rejected: it breaks storage compatibility, duplicate detection against IMDb links, and the details page. (b) Fetch `/{type}/{id}?append_to_response=external_ids` and skip the later hydration lookup. Rejected for now: it couples resolution to hydration and complicates the cache; hydration after resolution costs one extra request per card, inside the existing per-movie budget.

### D2. The add pipeline becomes asynchronous only where it must
Text with only IMDb links keeps the synchronous path, so IMDb cards still appear immediately (spec: "Paste an IMDb link adds a movie card instantly"). Text with any TMDB reference awaits its resolutions, shows a transient "Resolving TMDB links…" toast, disables the submit button, and then adds everything in order. The page's `track` bookkeeping already makes the pending work awaitable for tests.

Failure of one link does not fail the batch: it is counted as invalid (or "no IMDb id") in the summary, and the others are added.

### D3. Keyless builds reject TMDB links up front
If `resolver.tmdbEnabled` is false, TMDB references are counted and rejected with one message ("TMDB links need a TMDB key…") before any request. No fallback is attempted: without a key there is no way to learn the IMDb id of a TMDB title (the TMDB website is not fetchable from a browser because of CORS).

### D4. The details page takes `?tmdb=movie-278` as a second address form
It reuses `resolveTmdbRef` and then continues exactly as for `?id=tt…`. Board cards keep linking with `?id=`, so existing links do not change.

### D5. Credential validation lives in `readConfig`
`readConfig(env)` returns `{ tmdbKey, tmdbEnabled, warning? }`. A value matching `/^[0-9a-f]{32}$/i` (after trim) enables TMDB; blank is silently keyless; anything else is keyless with a warning that names the problem but never includes the value. `PUBLIC_TMBD_API_KEY` set without the correct name adds a misspelling warning. The warning is logged once by the module that calls `readConfig` at load (build time for Astro, so it shows in `pnpm build`, `pnpm dev`, and Compose logs) and is tested as a pure return value.

Alternative: accept the v4 token and send it as `Authorization: Bearer`. Rejected: it is a different request shape, adds a CORS preflight, and the v3 key is the documented, tested path. A rejected v4 token with a clear warning is cheaper than a second auth mode.

### D6. Docker passes the key explicitly to `dev` only
`dev` keeps `env_file: .env` (optional) and adds `environment: PUBLIC_TMDB_API_KEY: ${PUBLIC_TMDB_API_KEY:-}` so a host-exported variable works without a file. Precedence follows Compose: the `environment` entry would override `.env`, so it uses the interpolation form, which Compose resolves from the shell first and the project `.env` second, giving one consistent rule. `preview` and `test` get no variable and no build argument, preserving "no secret in an image". The check is `docker compose config --format json`, with no daemon needed for the config-level tests; the one test that starts `dev` joins the existing Compose smoke suite.

### D7. Glass: three layers, one blur
Constraints: no nested glass, no blur halos, contrast stays at AA, and the opaque fallbacks stay.

1. **Ambient ground.** `body::before` keeps the vertical gradient and gains a few large, low-opacity radial highlights (orange to amber hues only) layered above it in the same fixed element. Tokens: `--ground-glow-*` for the highlights. This gives the blur something to blur and the saturation boost something to saturate.
2. **Lighter tint, darker backdrop.** The tint alpha drops to at most 0.5 (spec), and `backdrop-filter` gains `brightness(<1)` so the brightest backdrop a pane can sit over, `--ground-peak`, is darker than before. Contrast is protected by the darker backdrop instead of by an opaque tint. `--ground-peak` is recomputed to include the brightness factor, and `tokens-contrast` plus the pixel contrast tests are the arbiter: values are tuned until they pass, not guessed.
3. **Sheen.** A `linear-gradient(135deg, rgba(255,237,213,.12), transparent 40%)` as a second background layer on the pane (not a pseudo-element with its own filter), keeping one backdrop filter per pane.

**Finding (task 7.1).** The first browser run (`tests/a11y/glass.test.ts`, every pane kind at both viewports) found no pane kind with a missing or neutralised filter: the computed backdrop filter is a blur of 20px on the navbar, hero panel, control panel, movie card (during and after `card-in`), modal dialog, toast, and details section, and a hard edge placed behind each one is spread over about 50px while the raw edge stays within 3px. The entrance animation and stacking contexts are therefore not the cause. The cause is the one in Context: the blur has nothing to act on (a smooth gradient) and the 0.60 to 0.68 tint hides what little there is. The tests that fail before the style change are the ones for translucency, ambient light, and sheen (tasks 7.2 and 7.3); the blur tests stay as regression guards. Measuring a pane in isolation needs every other pane hidden, because a toast and a modal sit over other panes whose own blur would otherwise count as theirs.

If the first failing test shows the real cause for cards is the entrance animation or a stacking-context problem, the fix for that is applied in `components.css` and the three layers still apply to every pane.

### D8. Blur is proven by an edge test, not by reading computed styles alone
A computed `backdrop-filter` can be set and still do nothing visible (the current situation). The Chromium test injects a fixed, full-height, hard-edged light/dark split behind the ground layer (`z-index: -1`, above `body::before`), screenshots a horizontal line through a pane and through the open ground, and compares the 10 to 90 percent rise distance of the luminance step. Behind a frosted pane the rise MUST be wider by a margin tied to the blur radius. This runs per pane kind with the existing `openSession` matrix, at both viewports. Computed-style checks complement it for the animated-card timing cases.

## Risks / Trade-offs

- [Lighter tint breaks contrast] → The darker backdrop (`brightness`) carries the contrast; `tokens-contrast` and the sampled-pixel suite fail the build if it does not. If AA cannot be met at 0.5 alpha, the alpha threshold in the spec is revisited with the user rather than relaxed silently.
- [`backdrop-filter` cost with nine cards plus panes] → One filter per pane, no nested filters, and the blur stays at 20px or less. The reduced-transparency path still removes it.
- [A TMDB link costs a request that IMDb links do not] → One request per link, queued, deduplicated by key, and cached for the session (existing queue behavior).
- [TMDB title with no IMDb id] → Rejected with a specific message; recorded as a non-goal.
- [A real key is required to exercise TMDB paths] → Tests use MSW doubles and explicit test keys passed through options; no test reads `.env`. The only place the real `.env` matters is the optional Compose smoke test, which sets its own throwaway key in the process environment.
- [The key is public in the bundle] → Unchanged and documented; only the read-only v3 key is accepted, which is also why v4 tokens are refused.

## Migration Plan

No data migration: board and vote storage keep their keys and shapes. Order of work follows `tasks.md`: tests first, then the link grammar, then the pipeline, the credential check, Docker, glass, docs. Rollback is a plain revert; nothing persisted changes shape. After the change is applied and merged, the repository owner needs `TMDB_API_KEY` set to the v3 key in GitHub (name unchanged).

## Open Questions

- The exact brightness factor and tint alpha come out of the contrast tests during apply; the spec bounds them (blur at least 16px, alpha at most 0.5, AA contrast).
