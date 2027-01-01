# Proposal

## Why

The winner reveal still uses the original compact modal: a small hero, a dense ranked list, and a radial celebration. The preceding responsive and focus changes need one final reveal surface that remains readable on PC, TV, tablet, and phone without changing the established tally or blind-voting behavior.

## What Changes

- Redesign the winner dialog as a responsive glass results surface with a prominent winning poster, clear English result copy, vote share, total votes, and a ranked summary that remains complete for every loaded movie.
- Preserve deterministic reveal behavior: missing votes block the action, unavailable movies are excluded, ties follow insertion order, and every opening recalculates from current state.
- Replace the decorative celebration with restrained gold emphasis and motion from the existing design tokens. Reduced motion MUST produce no reveal animation.
- Keep one visible Close control, modal focus containment, Escape and Back cancellation, focus return to Show winner, keyboard and D-pad reading, and complete four-edge focus indicators.
- **BREAKING (UI contract):** replace the compact winner hero and row layout. This does not change vote allocation, winner selection, persistence, or the private-voting contract.
- Add unit, integration, accessibility, and end-to-end scenarios using red, green, and refactor steps. Every test body MUST use explicit `// Arrange`, `// Act`, and `// Assert` phases.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `voting`: the result dialog SHALL present the same deterministic tally through a revised responsive results hierarchy.
- `visual-theme`: the winner results surface SHALL use the existing liquid-glass, accent, type, spacing, radius, and motion tokens without pictographic decoration.
- `accessibility`: the winner results SHALL provide Close, Escape, Back, focus return, D-pad reading, unobscured focus, reduced-motion, and responsive overflow behavior.

## Impact

- Astro and TypeScript: `src/components/WinnerModal.astro`, winner rendering in `src/scripts/board-page.ts`, and a cohesive winner-results controller if required by the design.
- Styles and references: `src/styles/components.css`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, `PRODUCT.md`, and `README.md` only where the current contracts become stale.
- Tests: unit winner rendering helpers, integration modal behavior, accessibility geometry/contrast/focus, and the existing critical end-to-end family-night journey.
- Browser validation: accessibility and end-to-end suites SHALL run through Docker Compose.
- Runtime semantics, APIs, dependencies, and external data sources remain unchanged.
