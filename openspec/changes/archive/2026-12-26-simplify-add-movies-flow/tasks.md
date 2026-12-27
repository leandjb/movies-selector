# Tasks

## 1. Dialog Flow Red Tests

- [x] 1.1 Add failing Arrange/Act/Assert integration tests for the two-choice main screen, Search route, Advanced route, and each of the three advanced subflows; run the focused tests and observe failure.
- [x] 1.2 Add failing tests for Back one level, Close/Escape from every level, focus return, stale cancellation, duplicate, empty, full-board, and failure states; the focused suite SHALL show the missing hierarchy.
- [x] 1.3 Add failing browser tests for PC, TV ultrawide, and Mobile landscape composition, one-row/column behavior, visible focus, and internal result scroll; run the a11y selectors and observe failure.

## 2. Main and Advanced Screen State

- [x] 2.1 Implement the explicit MAIN/SEARCH/ADVANCED/LINK/USERNAME/GIST screen state and one active visible screen; unit and integration tests SHALL prove each transition.
- [x] 2.2 Recompose the main Add screen to show only `Search by title` and `Advanced imports`; the DOM-contract tests SHALL prove approved copy and absence of advanced fields.
- [x] 2.3 Recompose Advanced imports into three routes and reconnect the existing direct-link, username, and Gist services; focused tests SHALL prove no accepted input or bounded pipeline behavior changed.

## 3. Back, Focus, and Cancellation

- [x] 3.1 Implement one-level Back and screen-origin focus restoration; keyboard and D-pad integration tests SHALL prove focus returns to the triggering choice.
- [x] 3.2 Implement Close/Escape cancellation for active title-search and Gist work; stale-result tests SHALL prove no board or UI mutation after close.
- [x] 3.3 Keep result and picklist focus visible during async updates; browser tests SHALL prove Tab, arrows, Enter, Back, and Escape behavior across long result sets.

## 4. Responsive Dialog and Copy

- [x] 4.1 Implement PC/TV vertical choices and Mobile landscape compact columns without duplicate IDs or wrapped labels; integration and geometry tests SHALL pass.
- [x] 4.2 Apply the approved short English copy for Search, Advanced imports, link, username, and Gist forms; DOM and no-emoji detector tests SHALL pass.
- [x] 4.3 Bound result/picklist scroll inside the dialog while keeping Close and Back visible; browser tests SHALL prove no clipping or document scroll.
- [x] 4.4 Update `DESIGN.md`, `.impeccable/design.json`, and related accessibility expectations; design-doc and detector tests SHALL pass.

## 5. Integration Verification

- [x] 5.1 Run focused unit tests, `pnpm test:integration`, `pnpm test:a11y`, `pnpm exec astro check`, `pnpm build`, and `pnpm exec impeccable detect dist`; every command SHALL pass.
- [x] 5.2 Run `pnpm exec openspec validate simplify-add-movies-flow --strict`; the change SHALL validate with no strict errors.

## Workflow follow-up

- Apply this change only after the responsive shell exposes the finalized `Add movies` trigger and dialog geometry.
- Archive and sync the completed change after its implementation is verified.
