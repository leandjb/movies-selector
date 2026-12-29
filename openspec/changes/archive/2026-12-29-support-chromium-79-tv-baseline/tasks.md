# Tasks

## 1. Reference Contracts for the Engine Floor

- [x] 1.1 Add AAA-formatted unit assertions for the scenarios "Reference documents state the floor" and "Older engines are out of scope". They check that `PRODUCT.md` and `README.md` name Chromium 79, webOS TV 6.x, and `Chrome/79.0.3945.79`, and state that older engines are unsupported. Run `pnpm test:unit -- interface-reference-contracts.test.ts` and observe the intended failure.
- [x] 1.2 Add the browser support statement to `PRODUCT.md` (Platform and Operating Context) and a Browser support section to `README.md`. Verify `pnpm test:unit -- interface-reference-contracts.test.ts design-docs.test.ts` passes.
- [x] 1.3 Update `DESIGN.md` and `.impeccable/design.json` (`focusRecipe`) together. Record that the focus ring has a floor fallback with identical declarations, that flex-gap and `aspect-ratio` have floor-only fallbacks, and that `scrollbar-width`, `corner-shape`, and `backdrop-filter` are enhancement-only, with no token value changes. Verify `pnpm test:unit -- design-docs.test.ts impeccable-detect.test.ts` passes.

## 2. Shared Floor Contract and Bundle Guard (Red)

- [x] 2.1 Add `@babel/parser` and `lightningcss` as explicit pinned dev dependencies with `pnpm add -D`. Verify `pnpm install --frozen-lockfile` succeeds.
- [x] 2.2 Create `tests/support/engine-baseline.ts` with one exported constant of prohibited post-79 syntax node types, prohibited runtime API members, and CSS features that need fallbacks. Add removal helpers for JSDOM and Playwright that read from that constant. Verify `pnpm exec astro check` passes.
- [x] 2.3 Write `tests/unit/engine-baseline.test.ts` over `inject("builtSite")`. Test names cover "Built bundle contains no post-79 syntax", "Source syntax is lowered by the build", "Shipped code avoids post-79 APIs", "A prohibited API is reintroduced" (fixture sample), "Placement does not rely on inset", and "Flex spacing does not rely on flex gap". Include known-bad fixture samples so each rule is proven to reject. Run `pnpm test:unit -- engine-baseline.test.ts` and observe failures for `?.`/`??`, `.at`, `replaceChildren`, `inset`, and flex `gap`.

## 3. Build Target and Runtime APIs

- [x] 3.1 Set `vite.build.target` and `vite.build.cssTarget` to `chrome79` in `astro.config.mjs`. Verify the syntax and `inset` assertions in `pnpm test:unit -- engine-baseline.test.ts` pass.
- [x] 3.2 Add the AAA integration test "Add dialog advances without Array.prototype.at" to a new `tests/integration/engine-baseline.test.ts`, using the removal helpers and collecting uncaught JSDOM errors. Also add "Advanced imports advance without Array.prototype.at", "Remote Back leaves a subscreen without Array.prototype.at", and "Remote Back closes the dialog at its root without Array.prototype.at" with LG keyCodes 13 and 461. Run `pnpm test:integration -- engine-baseline.test.ts` and observe the failures.
- [x] 3.3 Replace the three `.at(-1)` calls in `src/scripts/board-dialog.ts` with index access. Verify the four Add dialog scenarios in `pnpm test:integration -- engine-baseline.test.ts` pass, along with `pnpm test:integration -- modals.test.ts title-search.test.ts spatial-navigation.test.ts`.
- [x] 3.4 Add the integration tests "Title search results render without replaceChildren" and "Details Up from Source reaches the last control without Array.prototype.at". Observe them fail, then replace `.at(-1)` in `src/scripts/board-page.ts` and `src/scripts/details-panel-controller.ts`. Verify both scenarios pass.
- [x] 3.5 Add `replaceContent(parent, ...nodes)` to `src/scripts/dom.ts` with an AAA unit test, and route all 19 `replaceChildren` calls through it (`board-page.ts`, `watch-panel-controller.ts`, `cards.ts`, `country-selector-controller.ts`). Verify all of the following pass: `pnpm test:unit -- engine-baseline.test.ts` (API assertions green), `pnpm test:integration`, and `pnpm exec astro check`.

## 4. Focus Indicator Fallback

- [x] 4.1 Add AAA tests for `EngineFallbacks` in `src/scripts/engine-fallbacks.ts`, constructed with the injected `document`. An injected document whose `querySelector(":focus-visible")` throws must receive `data-focus-fallback` on `<html>`; a supporting document must not. Run them and observe the failure.
- [x] 4.2 Implement `EngineFallbacks` focus detection and call it before `mountBoardPage` renders. Add the separate `html[data-focus-fallback] :focus` rule with declarations identical to `html :focus-visible` in `src/styles/layout.css`. Add a guard assertion that both declaration blocks match. Verify the scenario "Focus indicator applies without focus-visible support" passes in `pnpm test:unit -- engine-baseline.test.ts` and the integration tests.
- [x] 4.3 Add an accessibility test that forces `data-focus-fallback` in the pinned Playwright Chromium and asserts the complete four-side 3px accent ring on a keyboard-focused control. Add "Pointer focus stays unmarked in modern engines" without the attribute. Verify with `docker compose run --rm browser-test`.

## 5. Flex Gap and Aspect-Ratio Fallbacks

- [x] 5.1 Extend `EngineFallbacks` with flex-gap detection (`data-flex-gap-fallback`), covered by AAA tests that inject supporting and non-supporting probe measurements. Verify the tests fail first and then pass.
- [x] 5.2 Add scoped `html[data-flex-gap-fallback]` margin rules for the 22 non-wrapping flex `gap` rules. Add child margins with negative container margins for the 4 wrapping rules (`.menu__badges`, `.gist`, `.details-panel__chips`, `.watch-availability__chips`), reusing each rule's gap value. Verify "Flex spacing does not rely on flex gap" passes in `pnpm test:unit -- engine-baseline.test.ts`.
- [x] 5.3 Add `@supports not (aspect-ratio: 1 / 1)` fallbacks: explicit heights for `.winner-hero__poster` and `.winner-row__thumb`, and a padding-ratio box for `.menu__poster-wrap` (`2 / 3` and the Mobile landscape `16 / 7`). Add a guard assertion for "Media boxes keep their ratio without aspect-ratio". Verify `pnpm test:unit -- engine-baseline.test.ts` passes.
- [x] 5.4 Add an accessibility test that forces `data-flex-gap-fallback` and asserts that command-rail, modal header, and chip spacing match the `gap` geometry within 1px. Add "Thin scrollbars are unavailable" by asserting the carousel still snaps and keeps the focused card fully visible. Verify with `docker compose run --rm browser-test`.

## 6. Real-Browser Regression and Integration Proof

- [x] 6.1 Add the accessibility test "Real Chromium flow without post-79 APIs". It uses `page.addInitScript` to delete `Array.prototype.at` and `Element.prototype.replaceChildren`, collects `pageerror`, and drives open, Search by title, Back, Advanced imports, Back, and Back to close using only arrows, Enter, and keyCode 461. Verify with `docker compose run --rm browser-test`.
- [x] 6.2 Run the "Existing browser suites stay green" check: `docker compose run --rm browser-test` passes axe, contrast, theme, glass, keyboard, and smoke with no existing assertion changed. Verify with `git diff --stat tests/a11y`, which shows only additions.
- [x] 6.3 Run `pnpm build`, `pnpm exec astro check`, `pnpm test:unit`, `pnpm test:integration`, and `pnpm exec impeccable detect dist`, and verify all pass. `tests/unit/spec-coverage.test.ts` must report every new scenario as covered.
- [x] 6.4 Run `pnpm exec openspec validate support-chromium-79-tv-baseline --strict` and verify it passes.

## Workflow follow-up

- Archive the change after review so `browser-compatibility` becomes a main spec.
- Optionally confirm on the LG OLED48C1PSA that Add movies, Search by title, Advanced imports, and Back work. This is informational only and is not a completion criterion.
