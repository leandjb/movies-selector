# Proposal

## Why

Three defects and gaps surfaced after the Astro migration. The panes do not read as liquid glass: they sit over a smooth gradient with a near-opaque tint, so the background blur has nothing to blur and the panes look like flat dark boxes. Visitors who copy a link from TMDB cannot add it, because every add path only understands IMDb links. And the TMDB credential is easy to wire up wrongly: a misspelled variable name or a v4 read-access token (a long JWT) in place of the v3 API key silently turns the build keyless, with no hint of why.

## What Changes

- Restyle every pane (navbar, hero panels, control panels, movie cards, modals, toasts, details sections) so the glass is visibly frosted and refractive: ambient light behind the panes for the blur to act on, a lighter tint balanced by a backdrop brightness reduction, and a specular sheen. Contrast MUST stay at WCAG 2.2 AA. The root cause of "cards show no blur" is reproduced by a failing browser test before any style changes.
- Accept TMDB title links (`themoviedb.org/movie/<id>` and `/tv/<id>`, with optional slug, locale segment, and query string) everywhere IMDb links are accepted: the paste input, the gist and TXT import, and the details page. A TMDB link resolves to the movie's IMDb id through TMDB's `external_ids`, so board identity, storage, voting, and duplicate detection are unchanged.
- Without a TMDB key, a TMDB link is rejected with a message that says why, and no card is created.
- Validate the TMDB credential at build time: a value shaped like a v4 token is rejected, and a misspelled variable name is detected, each with a console warning that names the problem. Both leave the build keyless.
- Make the Docker environment pass the key to the `dev` service explicitly (from `.env` or the host shell), keep `preview` and `test` keyless, and prove both with Compose tests.
- Document the credential flow (variable names locally, in Docker, and as a GitHub Actions secret) in `README.md` and `.env.example`.
- Every critical use case is verified with Vitest (unit, integration, and Chromium accessibility levels). No task depends on a human check.

## Capabilities

### New Capabilities

- `tmdb-links`: parsing of TMDB title links, resolution of a TMDB reference to an IMDb id, and the shared behavior of every add path (paste, gist import, details page) for IMDb and TMDB links, including the keyless rejection.
- `tmdb-credentials`: validation of the TMDB credential (v3 key shape, v4 token rejection, misspelled variable name) and the documented, secret-safe way to supply it locally, in Docker, and in CI.

### Modified Capabilities

- `visual-theme`: panes become visibly frosted and refractive (ambient light, translucent tint, sheen), with every pane kind proven to blur what is behind it, including animated cards.
- `shortlist-import`: the paste input and the gist import accept TMDB links alongside IMDb links, and the summary counts them the same way.
- `movie-details`: the details page also accepts a TMDB reference.
- `dev-environment`: the `dev` service receives the TMDB key explicitly; `preview` and `test` stay keyless.

## Impact

- Code: `src/lib/links.ts`, `src/lib/config.ts`, `src/lib/metadata/tmdb.ts`, `src/lib/metadata/resolve.ts`, `src/lib/board.ts`, `src/scripts/board-page.ts`, `src/scripts/details-page.ts`, `src/components/AddLinkForm.astro`, `src/styles/tokens.css`, `src/styles/glass.css`, `src/styles/layout.css`, `src/styles/components.css`.
- Docs and tokens: `DESIGN.md` and `.impeccable/design.json` change together with `tokens.css`; `README.md`, `.env.example`, and `compose.yaml` change for the credential flow.
- Tests: new unit, integration, accessibility, and Compose tests; some existing tests change where requirements change (for example the config test and the contrast thresholds).
- No new runtime dependency. IMDb remains the board's identity and the fallback source. No network request goes through a proxy.
- Non-goals: TMDB-only cards for titles that have no IMDb id (such a link is rejected with a message), the v4 bearer-token flow, and a key-entry field in the UI.
