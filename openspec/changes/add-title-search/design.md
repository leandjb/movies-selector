# Design

## Context

Current movie ingestion accepts IMDb/TMDB links and GitHub Gists. The TMDB resolver can already map an IMDb id to a title, and it can resolve a TMDB title to an IMDb id for TMDB links. Search SHALL extend that identity path rather than create a parallel board record. The TV shell from `redesign-tv-board-ui` provides the Add dialog and spatial focus owner.

## Goals / Non-Goals

**Goals:**

- Make title search the first TV-friendly Add path.
- Bound query, result, response, and request lifecycles.
- Preserve IMDb id as the persisted board identity.
- Support movie and TV results through the existing hydration pipeline.
- Keep all search states deterministic for keyboard and D-pad tests.

**Non-Goals:**

- Fuzzy local search or offline catalogues.
- Search through IMDb, GitHub, or an arbitrary visitor-selected provider.
- Automatic adding while the visitor types.
- A backend or search index.

## Decisions

### Explicit-submit search

Search SHALL start only when the visitor activates Search. This avoids a request per keystroke and makes TV remote behavior deterministic. The controller MAY cache a bounded successful query result during the current dialog session, but it MUST invalidate stale results when the query changes.

### Service/controller split

- `TmdbTitleSearchService`: builds the allowlisted TMDB request, bounds the response, normalizes at most eight valid movie/TV records, and returns a typed candidate set.
- `TitleSearchController`: owns query, loading, result, selected-index, and error states; cancels stale requests and maps D-pad/keyboard events.
- `BoardSearchBridge`: resolves a candidate through the existing TMDB external-id path and calls the existing board add pipeline exactly once.

The service SHALL use constructor injection for fetch, sleep, limits, and abort dependencies. No class SHALL read global `window` or `fetch` outside its injected defaults.

### Result identity

TMDB search results are display candidates, not board entities. A candidate SHALL be selectable only when it has a valid media type and positive TMDB integer id. On selection, the existing external-id resolver SHALL produce an IMDb id. The result SHALL then enter the same duplicate, cap, storage, and metadata-hydration pipeline used by direct links.

The alternative of persisting `tmdbId` as the primary board identity was rejected because current deduplication, legacy storage, and direct IMDb links rely on IMDb ids.

### Bounded list model

Before normalization is mapped to UI data:

- Input is capped at 60 characters and trimmed.
- JSON body is capped by the common TMDB response reader.
- At most eight valid candidates are retained.
- One request is active per Add dialog.
- Result rows are fully rendered because eight is the intentional D-pad-visible maximum.

### Error and focus state

The controller SHALL expose `idle`, `loading`, `results`, `empty`, `error`, and `resolving-result` states. Closing the dialog cancels the active `AbortScope`. A stale request SHALL never transition state. After add, the dialog MAY close and the board SHALL focus the new or existing card; on error it remains on Search/Retry.

### Keyless behavior

The Search option SHALL remain visible to preserve a stable Add dialog layout, but it SHALL enter an unavailable state without sending a request when no valid TMDB key exists. The dialog SHALL keep Import and Paste reachable.

## Risks / Trade-offs

- **[TMDB result has no IMDb id]** -> Do not add; show a specific error and keep the search dialog open.
- **[Search rate limits]** -> Reuse the common one-retry request policy and show Retry only after bounded failure.
- **[Rapid remote submissions]** -> Disable repeated Enter while one candidate is resolving and cancel obsolete searches.
- **[Search quality differs by locale]** -> Use the browser language as a TMDB query language hint when supported, but never let locale override identity matching.

## Migration Plan

1. Add failing URL, normalization, limit, cancellation, and external-id tests.
2. Add the service and candidate types with injected network dependencies.
3. Add failing Add-dialog integration tests for no query, results, no results, failure, duplicate, full board, and focus.
4. Add the dialog controller and Astro view.
5. Reuse the board add pipeline for resolved IMDb ids.
6. Run unit, integration, a11y, type-check, build, and detector gates.

## Open Questions

- The displayed language tag MAY be localized after the current English-only UI copy is changed in a separate product decision; this change SHALL ship English labels.
