# Tasks

## 1. Preconditions

- [x] 1.1 Confirm that `redesign-movie-card` is archived. Verify that `pnpm exec openspec validate refine-details-panel --strict` exits zero.

## 2. Header Layout

- [x] 2.1 Add tests (Arrange-Act-Assert) in `tests/integration/dom-contract.test.ts` and an accessibility geometry case at panel widths 287px and 520px. They SHALL assert:
  - tabs and Close share row 1, with Close at the right edge;
  - the title reserves two lines and ends in an ellipsis;
  - tab, Close, and body positions are unchanged between "Up" and a four-line title;
  - the accessible name and the first line of About contain the full title.

  Verify that they fail under `pnpm test:integration -- dom-contract` and `docker compose run --rm browser-test`.
- [x] 2.2 Implement design D1 in `src/components/DetailsPanel.astro`, `src/scripts/board-page.ts`, and `src/styles/layout.css`. Verify that the same commands pass.

## 3. Watch States and Duplicate-Text Regression

- [x] 3.1 Add integration tests in `tests/integration/watch-panel.test.ts` (Arrange-Act-Assert):
  - United Arab Emirates (AE), both categories empty;
  - United Kingdom (GB), Streaming only;
  - Spain and Russia, one category empty each;
  - loading;
  - failure with Retry;
  - keyless.

  Each SHALL assert that no visible sentence repeats, that the country name is visible only in the control, that each category message is `None listed in this country.` when empty, and that `#watch-status` is visually hidden and holds the announcement. Verify that `pnpm test:integration -- watch-panel` fails.
- [x] 3.2 Implement design D2 in `src/scripts/watch-panel-controller.ts` and `src/components/WatchAvailability.astro`. Add the STREAMING and RENT separator. Verify that `pnpm test:integration -- watch-panel` passes.

## 4. Country Control

- [x] 4.1 Add tests (Arrange-Act-Assert):
  - a unit test for the control label and accessible name;
  - an accessibility geometry case at 287px and 520px.

  They SHALL assert that no visible label exists, that the control spans its row, that its rectangle is identical for `Cuba (CU)` and `Democratic Republic of the Congo (Kinshasa) (CD)`, that it stays on one line with the code and chevron visible, and that the accessible name is `Country: <name> (<ISO>)`. Verify that they fail.
- [x] 4.2 Implement design D3. Verify with `pnpm test` and `docker compose run --rm browser-test`.

## 5. Attribution Plate

- [x] 5.1 Add tests (Arrange-Act-Assert):
  - a unit test that `public/attribution/tmdb.svg`, `public/attribution/justwatch.svg`, and `public/attribution/SOURCES.md` exist and that `SOURCES.md` lists both source URLs;
  - integration tests for the exact notice text, one mark before the first "TMDB", one mark before "JustWatch", `alt=""`, no `tabindex`, absence in keyless builds, and absence of any notice in About;
  - a repository guard that provider `logo_path` values are never rendered.

  Verify that they fail.
- [x] 5.2 Add the official SVG marks and `SOURCES.md`. Implement design D4 with the light informational recipe. Record the scoped detector exception in `.impeccable/config.json` with its reason. Verify with `pnpm test` and `pnpm exec impeccable detect dist`.

## 6. Page Reading

- [x] 6.1 Add unit tests in `tests/unit/details-panel-controller.test.ts` (Arrange-Act-Assert) for design D5 in Watch and About: a visible next control, an off-screen next control, the bottom boundary leading to the source action, upward reading back to the tab, and the Left and Right exits. Verify that `pnpm test:unit -- details-panel-controller` fails.
- [x] 6.2 Implement design D5 in `src/scripts/details-panel-controller.ts`. Update or replace the tests that encoded the old jump-to-first-control behavior in the same task. Verify that `pnpm test:unit -- details-panel-controller` passes.
- [x] 6.3 Add accessibility keyboard journeys at 1280x720 (Arrange-Act-Assert): a thirty-paragraph About read fully before the trailer; Watch with twelve plus twelve chips showing the plate fully and unobscured before the source action; upward reading. Verify with `docker compose run --rm browser-test`.

## 7. References

- [x] 7.1 Reconcile `DESIGN.md` and `.impeccable/design.json` together. Cover the Details Side Panel, Details focus navigation, and Country and Provider Chips sections: header layout, Watch states, country control, attribution plate, and page reading. Verify that `pnpm test:unit -- design-docs interface-reference-contracts impeccable-detect` passes.

## 8. Integration Check

- [x] 8.1 Run `pnpm test`, `docker compose run --rm browser-test`, `docker compose run --rm e2e`, and `docker compose run --rm e2e-legacy`. Verify that all exit zero.

## Workflow follow-up

- The owner confirms the attribution wording and the mark usage against the current TMDB terms and the TMDB and JustWatch brand guidelines before publishing.
- Archive the change, then start `harden-dpad-focus`.
