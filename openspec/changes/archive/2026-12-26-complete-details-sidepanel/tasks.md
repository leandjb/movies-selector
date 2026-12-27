# Tasks

## 1. Panel rendering and synchronization tests

- [x] 1.1 Add failing integration tests with explicit `// Arrange`, `// Act`, and `// Assert` phases for full About, Watch, and Links content, basic-fact fallback, omitted unavailable fields, and no fabricated values; run the focused tests and observe the intended failures.
- [x] 1.2 Add failing tests for opening from card, click selection to another card, ArrowLeft/ArrowRight selection, A-to-B-to-C stale responses, same-card deduplication, and return focus to the latest card; run them and observe the failures.
- [x] 1.3 Add failing geometry and navigation tests for fixed tabs/Close, internal scroll, wrapped provider names, 16:9 two-card visibility, and ultrawide behavior; run the focused tests and observe the failures.

## 2. Complete panel behavior

- [x] 2.1 Implement generation-owned full-Details loading through the global coordinator; verify basic card facts render synchronously and stale responses cannot update the panel.
- [x] 2.2 Populate About with poster, title, year, score, runtime, genres, overview, and bounded cast; verify focused panel integration tests pass.
- [x] 2.3 Populate Links with trailer, TMDB, and IMDb actions and remove the internal full-Details route link; verify safe-link and panel tests pass.
- [x] 2.4 Implement selection-driven panel updates and update the Close origin when the selected card changes; verify click, D-pad, stale-response, and focus-return tests pass.
- [x] 2.5 Implement internal tab-body scroll and keep tabs/Close fixed; verify keyboard, D-pad, and geometry tests pass.

## 3. Country and watch behavior

- [x] 3.1 Add failing tests for saved-region-or-CO policy, browser locale ignored for a fresh state, malformed saved values, region failure, region Retry, empty selector prevention, country focus return, and CO/MX/ES/RU/AR provider switches; run them and observe the failures.
- [x] 3.2 Remove duplicate country click ownership and make the Watch panel controller the sole country owner; verify selector ownership tests pass.
- [x] 3.3 Implement the saved-region-or-CO policy and regional Retry; verify country unit and integration tests pass.
- [x] 3.4 Implement focus restoration and stale country/provider rejection; verify a11y keyboard tests pass.

## 4. Redirect compatibility

- [x] 4.1 Add failing build-output and integration tests for valid IMDb and TMDB `/movie/` redirects, invalid refs, keyless TMDB refs, base-path safety, and redirect-only markup; run them and observe the failures.
- [x] 4.2 Replace the interactive `/movie/` page with a bounded compatibility redirect that passes a validated reference to the board; verify redirect tests pass.
- [x] 4.3 Implement board parsing and temporary Details context with Add to board for legacy titles absent from the shortlist; verify integration tests pass.

## 5. Accessibility and design

- [x] 5.1 Add Chromium coverage for tab entry, internal scrolling, focus visibility, Close, Escape/Back, country cancel/apply, provider focus, and no stale content; run `pnpm test:a11y` and observe the intended failures before the behavior is complete.
- [x] 5.2 Update `DESIGN.md` and `.impeccable/design.json` with the fixed-header scroll-body panel, text-only Close, and panel width/height recipe; verify design guards and impeccable detection pass.
- [x] 5.3 Update product/README route descriptions to the compatibility redirect contract; verify documentation guards pass.

## 6. Integration verification

- [x] 6.1 Run `pnpm exec astro check` and verify strict TypeScript passes.
- [x] 6.2 Run focused Details, watch, country, redirect, keyboard, contrast, and network selectors and verify they pass.
- [x] 6.3 Run `pnpm test:unit && pnpm test:integration && pnpm test:a11y` and verify all active levels pass.
- [x] 6.4 Run `pnpm build && pnpm exec impeccable detect dist` and verify the build and detector pass.
- [x] 6.5 Run `pnpm exec openspec validate complete-details-sidepanel --strict` and verify strict validation passes.

## Workflow follow-up

- Apply after `polish-tv-board-shell` and `coordinate-network-requests`.
- Do not remove obsolete `/movie/` tests in this change; `prune-obsolete-tests` MUST remove them only after equivalent panel coverage and full-suite evidence exist.
