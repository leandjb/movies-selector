# Proposal

## Why

Movie Details currently opens a separate page, which breaks the horizontal TV flow, and it does not tell visitors where a title is available in their country. A side panel can preserve carousel context while adding bounded, country-specific watch availability from TMDB.

## What Changes

- Replace board-card Details navigation with a right-side, non-nested Details panel that retains the selected card and as many neighboring cards as fit.
- Add `Watch`, `About`, and `Links` tabs with D-pad and keyboard navigation.
- Add a country selector backed by TMDB-supported regions.
- Derive the initial country from a saved selection, then from the browser locale region when supported, otherwise from Colombia (`CO`); the application MUST NOT inspect or transmit the visitor's IP.
- Persist only the selected ISO country code, not an IP address or location history.
- Fetch regions once per session and cache them with explicit count and response-size limits.
- Fetch watch providers only for the selected movie and country.
- Display at most 12 provider chips per category, grouped as `Streaming` and `Rent`, with text labels and no provider logos.
- Add loading, unsupported-region, empty-provider, request-error, keyless-build, and retry states without fabricated availability.
- Keep direct TMDB and IMDb links, trailer, overview, genres, runtime, cast, and board membership behavior available through the panel.
- Require provider data attribution and source disclosure to be completed consistently with the existing static-deployment requirements.
- Add Vitest unit/integration and Playwright accessibility tests, all using Arrange, Act, Assert.

## Capabilities

### New Capabilities
- `watch-availability`: Country-aware TMDB provider-region selection and per-title streaming/rental availability with bounded, D-pad-operable presentation.

### Modified Capabilities
- `movie-details`: Details SHALL be presented in a side panel from the board while direct detail URLs remain valid.
- `accessibility`: Country selection, tabs, provider chips, focus return, errors, and panel navigation SHALL be keyboard and D-pad operable.
- `static-deployment`: Provider data sources and required attribution SHALL be disclosed without adding IP geolocation or a backend.
- `visual-theme`: The side panel SHALL conform to glass, contrast, symmetry, and responsive width rules.

## Impact

This change SHALL affect TMDB clients, country/provider normalization, storage, `Details` Astro components, board controllers, styles, design sources, and tests. It SHALL depend on centralized limits and the TV board shell, and SHALL preserve the existing direct details route for bookmarked URLs.
