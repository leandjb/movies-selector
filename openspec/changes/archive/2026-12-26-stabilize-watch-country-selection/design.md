# Design

## Context

See `proposal.md` and the `watch-availability` delta. The existing `CountrySelectorController` handles keyboard selection only and `WatchPanelController` remounts it after selection, adding listeners repeatedly. Provider data is normalized by country, while the upstream title endpoint can return a multi-country snapshot.

## Goals / Non-Goals

**Goals:**

- Keep `#country-control` as a real button with `Country name (ISO)`.
- Unify click, touch, keyboard, and D-pad confirmation.
- Close the popover deterministically and restore focus.
- Refresh Streaming and Rent for the active title and country.
- Distinguish successful-empty data from request failure.
- Reuse valid title snapshots without duplicating network work.

**Non-Goals:**

- Add IP geolocation or browser-locale country inference.
- Replace TMDB with another provider-data source.
- Persist provider payloads or country names in local storage.
- Change the deterministic saved-region-or-`CO` policy.

## Decisions

### Persistent country controller

`WatchPanelController` SHALL create one selector controller after regions load. The controller SHALL update its selected code and rerender its bounded options instead of being replaced on every selection. Event delegation SHALL own option activation so pointer, touch, Enter, and Space call one `selectRegion(code)` path.

Remounting was rejected because it accumulates listeners and makes hidden/open state depend on the number of prior selections.

### Atomic confirmation sequence

Country confirmation SHALL follow one order:

```text
validate code
  -> update button `Name (ISO)`
  -> persist ISO
  -> close popover and aria state
  -> restore control focus
  -> clear stale provider rows
  -> invalidate/cancel old provider generation
  -> resolve providers for title + country
```

Closing before asynchronous provider work prevents a network delay from keeping the popover visible.

### Title snapshot and country derivation

`WatchProviderService` MAY cache one bounded normalized snapshot per `mediaType + tmdbId`. The snapshot SHALL contain enough normalized country data to derive Streaming and Rent for the active country. The current country SHALL remain part of the coordinator/DOM freshness key even when a network fetch is reused.

Fetching a complete request for every country was rejected because TMDB's endpoint already returns a title-level country map and the network budget should avoid duplicate calls.

### Explicit category state

Watch rendering SHALL use a state per category:

```text
loading
ready
empty: "No ... services are listed for <name> (<ISO>)."
error: country-specific request message + Retry
```

The request-level error is separate from a valid payload whose selected country has no providers.

### Region fallback display

The control SHALL use a known `CO -> Colombia` fallback label before region data loads. After regions resolve, the display SHALL use the normalized English name and ISO code. Provider messages SHALL use that same pair.

## Risks / Trade-offs

- **[A title snapshot can grow]** → Normalize immediately, cap providers per category through the existing limit policy, and cache only bounded session data.
- **[Country changes while an old request is in flight]** → Invalidate the prior coordinator token and check `title + country + generation` before rendering.
- **[A selector controller survives a hidden panel]** → Keep it mounted but close it on panel close; do not duplicate event listeners.
- **[Empty category copy becomes verbose]** → Use one short country-specific sentence per category and keep Retry only for failure.
- **[Saved region is unsupported]** → Fall back to Colombia and render the supported fallback pair consistently.

## Migration Plan

1. Write failing pointer/touch, keyboard, D-pad, listener-count, provider-refresh, empty, failure, Retry, and stale-switch tests with Spain and Russia; observe red.
2. Replace remount-on-change with one persistent selector and event delegation until selection tests pass.
3. Add atomic close/focus/persistence transitions and country-specific rendering.
4. Add title-level normalized caching and stale invalidation while preserving request-coordinator boundaries.
5. Refactor duplicated rendering only after provider and focus suites are green.
6. Run focused unit tests, `pnpm test:integration`, `pnpm test:a11y`, `pnpm exec astro check`, `pnpm build`, and strict OpenSpec validation.

Rollback SHALL restore the previous selector interaction while leaving the region policy and provider endpoint ownership unchanged.

## Open Questions

None.
