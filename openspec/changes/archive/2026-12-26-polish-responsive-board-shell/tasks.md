# Tasks

## 1. Responsive Geometry Red Tests

- [x] 1.1 Add failing Arrange/Act/Assert unit and integration tests for shared top/bottom width, aligned three-region separators, one-row controls, PC/TV/Mobile breakpoints, and no horizontal overflow; run the focused tests and observe failure.
- [x] 1.2 Add failing browser tests for icon-plus-label and icon-only accessible names, full-board `Add movies` disabling, footer placement, and reflow; run `pnpm test:a11y` selectors that cover the new matrix and observe failure.
- [x] 1.3 Record the measured discrepancy and target assertions in the change notes without changing production code; verify the failing output names the width, wrapping, or overflow requirement.

## 2. Shared Rails and Control Recipes

- [x] 2.1 Implement the shared shell width and `1fr / 2fr / 1fr` rail geometry; the focused tests SHALL prove aligned rail edges, separators, centered regions, and no second row.
- [x] 2.2 Implement compact icon/label collapse and the 64x56px desktop/TV and 48x48px Mobile vote targets; browser tests SHALL prove names, focus, Enter, and D-pad activation.
- [x] 2.3 Update `DESIGN.md` and `.impeccable/design.json` for rail, button, focus, and compact recipes; the paired design-doc and immaculate-detector unit tests SHALL pass.

## 3. Budget, Readiness, and Capacity

- [x] 3.1 Add failing Arrange/Act/Assert tests for direct top-bar budget editing, fixed readiness-slot dimensions, focus preservation, and the 9/9 Add trigger; run the focused tests and observe failure.
- [x] 3.2 Move budget controls into the top rail and remove the VoteBudgetModal wiring; unit and integration tests SHALL prove budget limits, trimming, no modal open, and stable focus.
- [x] 3.3 Implement the passive remaining-vote region and primary `Show winner` transition; browser tests SHALL prove live announcement, unchanged dimensions, and reduced-motion behavior.
- [x] 3.4 Implement the `Add movies` nine-card disabled state and shared primary styling; integration and a11y tests SHALL prove pointer, keyboard, and D-pad rejection at full capacity.
- [x] 3.5 Remove obsolete budget-modal contracts and update `PRODUCT.md`, `DESIGN.md`, and DOM-contract tests; the focused unit and integration suites SHALL pass.

## 4. Cards, Details, Dialogs, and Footer

- [x] 4.1 Add failing browser geometry tests for `2 / 3` PC/TV cards, `16 / 7` Mobile landscape crops, visible metadata, equal card/Details outer height, bounded dialog bodies, and one-row footer; run them and observe failure.
- [x] 4.2 Implement the Mobile landscape crop and card data density; image geometry and a11y tests SHALL prove title/year/score remain visible without document overflow.
- [x] 4.3 Stretch the Details outer panel to the card row and preserve only active-body scrolling; geometry and keyboard tests SHALL prove equal outer height and fixed head/tabs.
- [x] 4.4 Implement responsive dialog widths and fixed header/body boundaries; PC, ultrawide, and Mobile landscape browser tests SHALL pass without clipped Close or Back actions.
- [x] 4.5 Implement the one-row footer and discreet `Data credits` disclosure with the approved copy; DOM, contrast, detector, and focus-return tests SHALL pass.
- [x] 4.6 Update `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, and `PRODUCT.md`; the documentation and detector unit tests SHALL pass.

## 5. Integration Verification

- [x] 5.1 Run `pnpm exec astro check`, focused unit tests, `pnpm test:integration`, `pnpm test:a11y`, `pnpm build`, and `pnpm exec impeccable detect dist`; every command SHALL pass for the final shell state.
- [x] 5.2 Run `pnpm exec openspec validate polish-responsive-board-shell --strict`; the change SHALL validate with no strict errors.

## Workflow follow-up

- Apply the change only through the explicit OpenSpec apply workflow after review.
- Archive and sync the completed change after its implementation and automated verification pass.
