# Proposal

## Why

TV browsers do not reliably provide clipboard or paste facilities, and entering full IMDb or TMDB URLs with a remote is slow and error-prone. A bounded title-search path is the primary input method needed for an accessible D-pad experience.

## What Changes

- Add a title-search option for movie and TV results inside the Add movies dialog.
- Query TMDB with a maximum 60-character query and show at most eight normalized results.
- Resolve a selected TMDB result to its IMDb identity before adding it to the existing board pipeline.
- Add loading, empty, failure, duplicate, full-board, stale-request, and abort states.
- Cancel obsolete searches and permit at most one active search request.
- Add a TV-first result list with poster, title, year, media type, and available score; Up/Down selects and Enter adds.
- Preserve direct IMDb/TMDB link input and Gist import as secondary paths.
- Require keyless builds and TMDB failures to leave the board unchanged and explain that search is unavailable without inventing fallback search data.
- Add Vitest unit and integration tests using Arrange, Act, Assert, plus browser keyboard/D-pad coverage.

## Capabilities

### New Capabilities
- `title-search`: Bounded, cancelable TMDB movie and TV title search that resolves selected results into the existing board identity model.

### Modified Capabilities
- `shortlist-import`: The Add flow SHALL support search results in addition to direct links and Gists, while preserving duplicate and nine-card limits.
- `accessibility`: Search entry, result navigation, loading, errors, and focus return SHALL be keyboard and D-pad operable.

## Impact

This change SHALL affect the TMDB client/normalizer, resolver, board controller, Add dialog, tests, and network doubles. It SHALL depend on the centralized limits and the redesigned TV command shell and SHALL NOT introduce a backend or a UI framework.
