# Tasks

## 1. Country policy and persistence

- [x] 1.1 Add failing Vitest unit tests with explicit `// Arrange`, `// Act`, and `// Assert` phases for saved-region priority, browser locale region extraction, unsupported locale fallback to `CO`, malformed storage, and no IP/geolocation calls, then verify the tests fail.
- [x] 1.2 Implement `WatchRegionPolicy` and persisted ISO-region storage, then verify the unit tests pass.
- [x] 1.3 Add failing tests for TMDB region normalization, duplicate codes, 250-entry cap, two-letter codes, and bounded names, then verify the tests fail.
- [x] 1.4 Implement the region URL builder, normalizer, and session cache, then verify region-limit and source tests pass.
- [x] 1.5 Document the country priority and privacy decision in `PRODUCT.md` and verify documentation guards pass.

## 2. Provider service and text-chip model

- [x] 2.1 Add failing unit tests for Streaming/Rent categorization, provider deduplication, 12-per-category caps, missing values, oversized JSON, and stale country requests, then verify the tests fail.
- [x] 2.2 Implement `WatchProviderService` and provider model using the bounded response reader and cancellation scope, then verify the focused tests pass.
- [x] 2.3 Add failing tests for selected-title-only fetching, keyless behavior, no-provider state, Retry, and no provider image requests, then verify the tests fail.
- [x] 2.4 Integrate provider failure and retry states without mutating board/vote state, then verify all provider service tests pass.

## 3. Country selector and Details panel controller

- [x] 3.1 Add failing unit/integration tests for panel open/close, `Watch`/`About`/`Links` tabs, selected-card preservation, and focus return, then verify the tests fail.
- [x] 3.2 Implement `DetailsPanelController` and connect it to the TV board shell, then verify panel lifecycle tests pass.
- [x] 3.3 Add failing tests for country selector opening, Up/Down, Enter, Back, letter search, and at most 8-10 visible rows, then verify the tests fail.
- [x] 3.4 Implement `CountrySelectorController` and its bounded list view, then verify keyboard and D-pad integration tests pass.
- [x] 3.5 Reuse the direct Details route rendering helpers and keep `/movie/?id=...` plus `/movie/?tmdb=...` routes valid, then verify direct-route integration tests pass.

## 4. Astro panel, provider chips, and design system

- [x] 4.1 Add failing rendering tests for text-only Streaming/Rent chips, provider categories, attribution, loading/error/keyless states, and no logo nodes, then verify the tests fail.
- [x] 4.2 Add the Details panel, Watch tabs, country control, and provider chip Astro components, then verify rendering tests pass.
- [x] 4.3 Add failing a11y/contrast tests for the panel, country selector, chips, long provider names, and SVG background, then verify the tests fail.
- [x] 4.4 Implement styles and verify `pnpm test:a11y` reports zero WCAG violations for all new panel states.
- [x] 4.5 Update `DESIGN.md`, `.impeccable/design.json`, and provider attribution/disclosure, then verify design and repository guards pass.

## 5. Network and static deployment verification

- [x] 5.1 Add failing network tests proving no IP/geolocation host is called and only allowlisted TMDB provider/region endpoints are used, then verify the tests fail.
- [x] 5.2 Wire allowed endpoint URL builders and keyless guards, then verify network allowlist tests pass.
- [x] 5.3 Add failing static deployment tests for the side-panel route, country persistence key, and provider attribution, then verify the tests fail.
- [x] 5.4 Implement the deployment/documentation changes and verify `pnpm build` plus repository output tests pass.

## 6. Verification

- [x] 6.1 Run `pnpm exec astro check` and verify strict TypeScript passes.
- [x] 6.2 Run the focused watch, region, panel, and direct-route selectors and verify all pass.
- [x] 6.3 Run `pnpm test:unit && pnpm test:integration && pnpm test:a11y` and verify the change passes without human-verification steps.
- [x] 6.4 Run `pnpm build && pnpm exec impeccable detect dist` and verify the built design is clean.
- [x] 6.5 Run `pnpm exec openspec validate add-details-watch-panel --strict` and verify the change validates strictly.

## Workflow follow-up

- Apply this change only after `centralize-ui-foundations` and `redesign-tv-board-ui`.
- Apply `remove-obsolete-tests` only after this and `add-title-search` are green.
