# Tasks

## 1. Shell Contracts and Red Tests

- [x] 1.1 Add failing Arrange-Act-Assert integration tests for no footer, no Data credits UI, no visible board H1, stable board naming, no budget progressbar, and required head attribution metadata; verify the intended failures.
- [x] 1.2 Add failing Dockerized Playwright scenarios for readiness transitions, D-pad entry into the top bar, winner activation, focus return, and complete focus rings on edge-aligned shell controls; verify the scenarios fail before implementation.

## 2. Footer and Head Metadata

- [x] 2.1 Remove footer markup, Data credits controller wiring, attribution panel, and obsolete source elements while moving the agreed attribution into head metadata or structured data; verify DOM contract and metadata tests pass.
- [x] 2.2 Remove obsolete footer styles and Impeccable recipes, update paired reference assertions, and verify `pnpm exec impeccable detect dist` has no unexplained findings.

## 3. Budget and Readiness

- [x] 3.1 Replace the progress-track markup, view-model width updates, and related CSS with the integrated squircle-inspired budget capsule; verify vote budget unit and integration scenarios pass.
- [x] 3.2 Remove slider-like readiness movement and render only passive missing status or the `Show winner` action in a fixed slot; verify readiness, empty-board, missing-vote, and reduced-motion tests pass.
- [x] 3.3 Remove the visible board H1 and assign the board an explicit accessible name; verify integration DOM contracts and axe tests remain clean.

## 4. Shell Spatial Focus

- [x] 4.1 Add one explicit board-shell spatial graph for top bar, cards, and command rail; verify keyboard and D-pad tests navigate budget, readiness, cards, and rail without pointer input.
- [x] 4.2 Add dynamic winner-zone participation without stealing focus when the final vote is allocated; verify the Dockerized browser flow keeps vote focus and reaches Show winner.
- [x] 4.3 Add focus gutters and contrast-safe outline treatment to clipped shell surfaces; verify four-edge pixel or geometry checks pass for the first, last, and edge-aligned controls.

## 5. Integration Proof

- [x] 5.1 Run `pnpm exec openspec validate polish-minimal-board-shell --strict`; verify the change passes.
- [x] 5.2 Run `pnpm exec astro check`, focused unit and integration suites, and the Dockerized Playwright suite; verify all commands exit successfully.
- [x] 5.3 Build and run `pnpm exec impeccable detect dist` plus the full unit, integration, and browser accessibility suites; verify zero regressions and zero unexplained detector findings.

## Workflow follow-up

- Archive this change after dependent shell behavior is complete.
- Start `simplify-add-dialog-controls` and `refine-details-panel-surface` only after this change is complete.
