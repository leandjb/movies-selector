# Design

## Context

The Add dialog owns five route screens with one repeated Back button per screen, while the result navigation explicitly moves focus onto those buttons. Add, winner, and clear-all surfaces also use separate Close markup and slightly different spacing. Current E2E coverage proves several selected flows but not a uniform route matrix.

## Goals / Non-Goals

**Goals:**

- Remove repeated Back UI without losing key-driven hierarchy navigation.
- Make Close placement and focus geometry identical across all dialogs.
- Prove every critical add/import route in the Dockerized browser suite.
- Preserve bounded search and import behavior.

**Non-Goals:**

- Flatten the Add screen state or remove Advanced imports.
- Change accepted identifiers, board limits, parsing, network ownership, or summaries.
- Remove keyboard or remote Back handling.
- Delete the route tests without replacement coverage.

## Decisions

### Back controls disappear, behavior remains

The five visible `*-back` buttons and `.modal__cancel` presentation SHALL be removed from the Astro screens and their click listeners. `BoardDialogController.back()` SHALL remain for `Back` events and SHALL preserve the current stack, return-focus target, and screen cancellation hooks.

Pointer and touch users close the dialog with the top-right `x` and reopen Add to choose a different route. This is preferred to retaining one Back control at a fixed bottom location because that control competes with forms, result scrolling, and Close.

### One `x` Close recipe

All modal and dialog close controls SHALL render a visible lowercase `x` with an accessible `Close ...` label. The size, top/right inset, squircle radius, padding, border, and contrast halo SHALL come from one shared recipe. The header reserves a Close exclusion area so titles and Search content cannot overlap it.

The text-only Close variant is removed even though the control remains; this avoids inconsistent labels and icon-text width while preserving an accessible name.

### Key ownership

Escape SHALL close the full dialog and cancel active search or import work. Back SHALL pop one screen while the stack has a prior route; on the main level it SHALL close. Input controls SHALL continue to own arrow keys for editing. Route-specific code SHALL stop propagation after a handled Back/Escape transition.

### E2E matrix

The Playwright 1.66.0 container SHALL own scenarios for:

- title search: loading, results, no results, failure, duplicate, keyless, Enter add;
- direct link: valid, invalid, duplicate, full-board;
- GitHub username: list, selection, no gists, failure, stale cancellation;
- Gist URL/ID: valid, invalid, failure, duplicate, board limit;
- every route: D-pad or keyboard navigation, Back behavior, Escape or `x`, focus return, no clipped focus.

## Risks / Trade-offs

- **[Pointer users cannot return to the parent route directly]** -> Close and reopen is the explicit contract; the Close control remains discoverable and top-right.
- **[Removing Back tests lowers coverage]** -> Replace each visible-button assertion with a key-driven Back or remote event scenario and retain the same screen stack evidence.
- **[Shared Close recipe conflicts with narrow dialogs]** -> Reserve a header grid area and test Mobile landscape, not only desktop.
- **[Async work survives screen exit]** -> Invalidate title search and Gist generations on Back and Close before returning focus.

## Migration Plan

1. Write failing Arrange-Act-Assert unit/integration/Playwright tests for no Back controls, key-driven Back, `x` Close geometry, focus separation, and all route outcomes.
2. Run the focused tests and observe the intended failures.
3. Remove the visible Back markup, event listeners, styles, and only their obsolete button assertions.
4. Apply the shared Close recipe to Add, winner, and clear-all surfaces.
5. Reconnect route cancellation and focus-return evidence to Back events.
6. Run focused suites, the Dockerized Playwright matrix, Impeccable detection, `astro check`, and full validation.
7. Roll back the presentation independently of the route state stack if geometry or cancellation tests fail.

## Open Questions

None. Pointer/touch route changes SHALL use the documented Close-and-reopen behavior.
