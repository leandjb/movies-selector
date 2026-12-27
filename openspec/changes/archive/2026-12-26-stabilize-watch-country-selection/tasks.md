# Tasks

## 1. Country and Provider Red Tests

- [x] 1.1 Add failing Arrange/Act/Assert unit tests for `Name (ISO)` labels, pointer/touch/keyboard activation, one persistent controller, and no duplicate listener after repeated changes; run the focused tests and observe failure.
- [x] 1.2 Add failing integration tests for Spain (`ES`) and Russia (`RU`) covering populated Streaming/Rent, partial-empty, both-empty, failure, Retry, and rapid switching; the suite SHALL show the missing refresh/state distinction.
- [x] 1.3 Add failing browser tests for popover close, focus return, live announcements, D-pad selection, visible country names, and no stale provider paint; run the a11y selectors and observe failure.

## 2. Persistent Country Selector

- [x] 2.1 Implement one persistent selector controller with delegated option activation and no remount on selection; unit listener-count and focus tests SHALL pass.
- [x] 2.2 Render the country button as `Name (ISO)` with `Colombia (CO)` fallback; integration tests SHALL prove Spain (`ES`) and Russia (`RU`) exact visible and accessible names.
- [x] 2.3 Implement the atomic confirmation sequence of label, persistence, close, focus return, and stale-row clearing; pointer, touch, keyboard, and D-pad tests SHALL pass.
- [x] 2.4 Update selector documentation and DOM contracts; the related unit tests SHALL pass and no old ISO-only label contract SHALL remain.

## 3. Provider Refresh and Freshness

- [x] 3.1 Implement title/country/generation freshness guards and cancellation through the request coordinator; stale Spain/Russia switch tests SHALL pass.
- [x] 3.2 Add a bounded title-level normalized provider snapshot and country derivation without duplicate endpoint work; cache, deduplication, and coordinator tests SHALL pass.
- [x] 3.3 Keep Retry bound to the current title and country; failure/Retry tests SHALL prove no prior-country result can render.
- [x] 3.4 Update network-policy documentation and tests; the network inventory and bounded-response suites SHALL pass.

## 4. Streaming, Rent, Empty, and Error Rendering

- [x] 4.1 Implement category-specific empty messages for Spain and Russia; integration tests SHALL distinguish Streaming-empty, Rent-empty, and both-empty successful states.
- [x] 4.2 Implement country-specific provider error and Retry rendering without treating failure as empty; integration tests SHALL prove the exact state separation.
- [x] 4.3 Add movie and series fixtures for ES and RU; provider unit and integration tests SHALL verify both media types and country payloads.
- [x] 4.4 Update accessible status copy and the Watch panel design recipe; browser live-region, focus, contrast, and detector tests SHALL pass.

## 5. Integration Verification

- [x] 5.1 Run focused unit tests, `pnpm test:integration`, `pnpm test:a11y`, `pnpm exec astro check`, `pnpm build`, and `pnpm exec impeccable detect dist`; every command SHALL pass.
- [x] 5.2 Run `pnpm exec openspec validate stabilize-watch-country-selection --strict`; the change SHALL validate with no strict errors.

## Workflow follow-up

- Apply this change only after the current side-panel planning contract is reviewed for compatibility.
- Archive and sync the new `watch-availability` capability after implementation verification.
