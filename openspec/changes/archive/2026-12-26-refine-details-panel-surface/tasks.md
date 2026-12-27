# Tasks

## 1. Details Contract and Red Tests

- [x] 1.1 Add failing Arrange-Act-Assert DOM tests for exactly two tabs, no Links tabpanel, no panel meta, no poster, no repeated title/year/score, no cast, and one fixed source action; verify the intended failures.
- [x] 1.2 Add failing About tests for the DETAILS/Duration-chip/genre-chip/STORY order, omitted unavailable fields, optional trailer, and no fabricated content; verify the focused tests fail before refactoring.
- [x] 1.3 Add failing Dockerized Playwright scenarios for panel height stability, Mobile landscape layout, country popover geometry, two-tab focus levels, source activation, and complete Close/chip focus rings; verify they fail before implementation.

## 2. Panel Structure

- [x] 2.1 Remove Links tab markup, Links tabpanel, related controller tab type, and obsolete Links-specific tests while adding source-action coverage; verify the rendered tablist contains Watch and About only.
- [x] 2.2 Remove `details-panel-meta`, poster markup/rendering, cast markup/rendering, duplicate About title/year/score, and obsolete styles; verify the selected-card header remains the single identity.
- [x] 2.3 Apply the shared top-right `x` Close recipe and keep title, tabs, body, and source action in fixed grid regions; verify geometry and panel height remain stable.

## 3. About Refinement

- [x] 3.1 Render Duration as one non-interactive chip and each genre as a wrapping non-interactive chip under DETAILS; verify unavailable values are omitted.
- [x] 3.2 Render overview under STORY and retain a trailer action only when a trailer URL exists; verify no placeholder text or duplicate title/year/score is created.
- [x] 3.3 Verify About scroll and focus behavior in short Mobile landscape and ultrawide viewports using the Dockerized Playwright suite.

## 4. Watch and Source Actions

- [x] 4.1 Refactor Streaming and Rent providers into wrapping interactive chips with category-specific empty/error states; verify provider names, URLs, focus, and live states pass.
- [x] 4.2 Convert the country list into an anchored bounded popover that does not reflow the body, and preserve one controller, country persistence, stale-response guards, and focus return; verify unit and browser scenarios pass.
- [x] 4.3 Add the fixed source action outside the tablist, choose TMDB when resolved and IMDb otherwise, and preserve safe external-link attributes; verify both source branches and Enter/D-pad activation.

## 5. Integration Proof

- [x] 5.1 Run `pnpm exec openspec validate refine-details-panel-surface --strict`; verify the change passes.
- [x] 5.2 Run `pnpm exec astro check`, focused unit/integration suites, the Playwright 1.66.0 Docker browser suite, and Impeccable detection; verify every command exits successfully.
- [x] 5.3 Run the full unit, integration, and browser accessibility suites; verify selected-card synchronization, stale cancellation, country refresh, focus return, and two-tab behavior remain intact.

## Workflow follow-up

- Archive this change after the minimal responsive Details panel is complete.
- Start `prune-obsolete-ui-and-tests` only after this change and `simplify-add-dialog-controls` are complete.
