# Design

## Context

See `proposal.md` for the motivation. The current Astro component creates a compact dialog with one winning hero and a dense ordered list. `board-page.ts` renders both regions directly, adds a celebration class, and reuses the modal helper for focus containment and focus return. Existing winner tally logic is already pure and SHALL remain unchanged.

The result must work after the planned board geometry, TV focus, country-selector, and portrait-feed changes. It SHALL reuse the current design tokens and the established class-controller architecture. No host browser installation is an option; browser proof SHALL use the Docker Compose services.

## Goals / Non-Goals

**Goals:**

- Make the winning movie and complete ranking readable on PC, TV, tablet, and phone.
- Keep all tally preconditions and deterministic outcomes unchanged.
- Give keyboard, D-pad, touch, and pointer users equivalent open, read, and cancel routes.
- Remove celebration-specific pictographic styling while retaining restrained gold emphasis.
- Prove the redesigned surface through TDD with explicit AAA phases in every test.

**Non-Goals:**

- Changing vote allocation, storage, budget, card order, tie-breaking, or movie availability.
- Showing a live leader before the reveal.
- Adding winner history, sharing, playback, external actions, new data requests, or a new dependency.
- Replacing the established modal focus helper or dialog semantics.
- Adding a separate winner route or backend.

## Decisions

### D1. A static Astro shell owns semantics; one controller owns changing results

`WinnerModal.astro` SHALL provide the stable dialog shell, title, Close control, winning region, and ranked result region. `WinnerResultsController` SHALL receive injected document, window, and modal dependencies, render bounded result rows, own reveal-only state, and expose open/close behavior.

The pure `tallyResults()` module remains unchanged and testable without the DOM. A class controller is preferred over extending the existing render function because the redesigned result has state, scrolling, focus, and lifecycle concerns. A framework or duplicated procedural handler is rejected.

### D2. Wide and narrow layouts use the same document order

On wide viewports, CSS Grid SHALL place the winning poster and identity beside the ranked rows. On narrow or portrait viewports, the same nodes SHALL stack in DOM order. The dialog body SHALL be the single scroll container; the header and Close control remain fixed.

This preserves reading order and screen-reader order without maintaining separate markup. A responsive alternate component is rejected because it can drift in content, focus behavior, or test coverage.

### D3. Gold emphasis replaces pictographic celebration

The winning region SHALL use existing informational and accent recipes, including the gold accent, type scale, pane fill, borders, radii, and motion tokens. The controller MAY apply a short reveal class that animates opacity or a background wash. It SHALL remove radial confetti and application-authored pictographic decoration.

When reduced motion is active, the final state SHALL render immediately with no transform or transition. A canvas or particle library is rejected as unbounded work and inconsistent with the no-pictogram contract.

### D4. Close remains the one stable focus target

Opening focuses Close. The Close control, Escape, Back, and backdrop SHALL close through the existing modal lifecycle and restore focus to the Show winner button. The controller SHALL map Up and Down to deterministic scrolling of the result body without changing tally state. Focus indicators use the shared complete four-edge recipe.

The ranked rows remain informational and SHALL NOT gain artificial tab stops merely to make them scrollable. Enter activates only an actual control. A focusable row list was rejected because it adds a misleading remote stop to non-actionable data.

### D5. Every layer proves a different boundary

- Unit tests SHALL prove the controller's bounded rendering, fresh recalculation input, result ordering, reveal-state cleanup, and direction scrolling with injected dependencies.
- Integration tests SHALL prove Astro markup, labels, open/close routes, focus return, and no tally-semantic regression in jsdom.
- Accessibility tests SHALL prove axe, contrast, geometry, four-edge focus, reduced motion, D-pad reading, and responsive overflow in the browser image.
- End-to-end tests SHALL extend the family-night journey to prove the redesigned result in Chromium, Firefox, WebKit, and Chromium 79.

Every added or rewritten test body SHALL use `// Arrange`, `// Act`, and `// Assert`. Each phase begins red with a focused failing command, moves to green after the smallest production change, and ends with the refactor-safe full suite.

### D6. References change with the component

This change SHALL update `PRODUCT.md`, `DESIGN.md`, and `.impeccable/design.json` together where the responsive result behavior or recipe becomes stale. `README.md` changes only if a supported verification command changes. `.impeccable/config.json` receives only a justified detector exception; no design token changes are planned.

## Risks / Trade-offs

- **[Risk] A large shortlist makes the result body scroll.** -> The full ordering remains present, the header stays fixed, and directional reading moves the one scroll container.
- **[Risk] A prominent poster makes the dialog too tall on short TV viewports.** -> Poster size derives from available height, with a minimum readable width and internal body scrolling rather than viewport overflow.
- **[Risk] Removing the radial celebration weakens the reveal moment.** -> Existing gold emphasis, the large winning identity, and one token-based transition preserve hierarchy without pictographic decoration.
- **[Risk] A controller duplicates modal ownership.** -> The modal helper remains the focus-trap and cancellation authority; the result controller owns only result rendering and reading.

## Migration Plan

1. Archive `add-portrait-mobile-feed`, then validate this change.
2. Add failing controller, integration, accessibility, and end-to-end assertions.
3. Replace the Astro shell and rendering path while retaining the tally module.
4. Remove the old compact celebration styles and stale selectors in this change.
5. Reconcile product, design, detector, and detector-exception references that describe the result surface.
6. Run unit, integration, accessibility, end-to-end, legacy end-to-end, type-check, build, Impeccable, and strict OpenSpec gates.
7. Archive the change, then start the final cleanup.

Rollback is a revert of this change; it does not require data migration or a storage-version change.
