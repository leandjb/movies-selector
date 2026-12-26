# Design

## Context

The board currently renders a vertical equal-column grid, repeats vote controls on every card, and places import and budget controls in a two-column hero. Existing modal behavior relies on a functional focus helper. The redesign depends on the limit and lifecycle foundations from `centralize-ui-foundations`; see both proposals and their specs for scope boundaries.

## Goals / Non-Goals

**Goals:**

- Replace vertical scrolling with one landscape carousel.
- Provide a single, predictable selected-card action model for mouse, keyboard, and D-pad.
- Keep all action surfaces symmetric and full-height-aligned.
- Reflow cards beside a Details panel rather than covering them.
- Add an original, low-opacity SVG pattern without reducing contrast.
- Introduce stateful TypeScript controllers and Astro-rendered component shells.

**Non-Goals:**

- Multi-device participant synchronization or voter identity.
- Autoplay, carousels that loop, or pointer-only drag behavior.
- A UI framework, virtual DOM, backend, or canvas renderer.
- Changing TMDB/IMDb content or the direct-details data sources.

## Decisions

### Component boundary

Astro components SHALL render semantic shells and templates only:

- `BoardShell.astro`: top bar, carousel region, bottom rail.
- `MovieCard.astro`: poster-first selected-card template without repeated controls.
- `CommandRail.astro`: three symmetric zones and selected-movie actions.
- `ModalShell.astro`: glass dialog with one active content screen.
- `RotateLandscape.astro`: portrait fallback.
- `GroundPattern.astro`: local decorative SVG.

Stateful TypeScript classes SHALL attach behavior:

- `CarouselController`: visible range, selected ID, snap position, and reflow.
- `SpatialFocusController`: zone/row/column focus graph and D-pad key mapping.
- `CommandRailController`: binds actions to the selected movie and board state.
- `BoardDialogController`: extends the foundation Dialog controller with screen navigation.

Each controller SHALL accept injected document/window/state dependencies for deterministic Vitest tests. Pure board and vote modules SHALL remain unchanged except for their callers.

### Carousel sizing

The carousel SHALL reserve a minimum readable card width and compute:

```text
visible count = floor((carousel width + gap) / (minimum card width + gap))
visible count = clamp(3, visible count, 5)
```

When a Details panel is open, the calculation uses only the remaining width and MUST clamp to at least two cards. If two cards cannot meet the minimum, the page SHALL use the supported rotated/large landscape fallback rather than compressing text or overlays.

The alternative of fixed breakpoint-only 3/2/1 columns was rejected because it cannot adapt to a 21:9 workspace or reserve room for a dynamic side panel.

### Focus graph

The spatial navigator SHALL use a graph of focus zones rather than inferring geometry from `getBoundingClientRect()` on every key press. A zone exposes rows and columns in visual order:

- Top status zone.
- Carousel cards zone.
- Details panel zone when open.
- Bottom selected action zone.
- Bottom global action zones.

Up/Down changes zone or row. Left/Right changes column. A separate text-editing mode MUST suppress spatial navigation while an input or native keyboard owns the arrow keys.

The alternative of automatic geometric hit-testing was rejected because Smart TV browser layout and focus metrics vary and can produce diagonal or unstable targets.

### Symmetric action rail

The bottom rail SHALL use three equal outer zones:

- Add movies on the left.
- `Details`, `Vote -`, count, `Vote +`, and `Remove` in the center.
- Clear all on the right.

Every control in the rail SHALL share height, radius, typography, padding family, and baseline. Remove and Clear all SHALL use red text/fill/border but the same structure. The count is a non-action status target unless it needs to open another view; no D-pad stop is required for it.

Clear all and Remove SHALL execute immediately. Focus and a short announcement provide feedback. The alternative of destructive confirmations was rejected after the user explicitly selected immediate behavior; critical destructive rows remain spatially separated and fully labeled to reduce accidental activation.

### Card rendering

Cards SHALL be poster-first and SHALL show only:

- Poster.
- Title.
- Year and score.
- Selection state.

No vote counter, link badge row, remove overlay, or Details link SHALL repeat on each card. The selected movie's actions remain in the bottom rail, which is the single source for current vote count.

### Decorative pattern

`GroundPattern.astro` SHALL render one local inline SVG with one reusable `<pattern>` and `<symbol>`. The motif is an original octagon-inspired lattice with stepped corners, `18-24` unit strokes, 4%-8% opacity, and an orange gradient. It SHALL be fixed, decorative, non-focusable, unanimated, and independent from user/network data.

The alternative of loading a sampled Wayuu image was rejected for cultural attribution, file weight, licensing ambiguity, and the inability to control contrast and resolution independently.

### Reduced-motion and reduced-transparency

Carousel motion SHALL be disabled or immediate under reduced motion. Under reduced transparency, panes SHALL use the existing opaque fallback and the SVG layer SHALL be hidden or further attenuated. Browser support for backdrop filters SHALL continue to use the opaque fallback already defined in the design system.

## Risks / Trade-offs

- **[Remote focus fragmentation]** -> Use one spatial graph, one active selection, and a single `focused` owner rather than independent handlers.
- **[Two visible contexts when Details is open]** -> Keep the selected card visible and route Back before allowing focus to leave the panel.
- **[Destructive action activated accidentally]** -> Use red labels, separate endpoints in the rail, explicit Enter activation, an announcement, and focus recovery.
- **[Pattern contrast varies with backdrop]** -> Keep opacity low and retain the existing pixel-sampled a11y tests for every pane.
- **[Ultrawide oversizing]** -> Enforce a maximum visible count of five and reuse equal-width cards.

## Migration Plan

1. Add failing unit tests for selection, order, and focus-zone graph behavior.
2. Add failing integration tests for no-hover operation, immediate Remove/Clear all, and focus return.
3. Build the Astro shells and class controllers without changing domain behavior.
4. Replace the vertical board and hero controls behind the tested controller boundary.
5. Add SVG pattern, tokens, `DESIGN.md`, and `.impeccable/design.json` entries together.
6. Run unit, integration, a11y, build, type-check, and impeccable gates.
7. Remove obsolete selectors only in the final `remove-obsolete-tests` change.

## Open Questions

- Exact viewport height threshold for forcing landscape mode MAY be tuned from automated geometry tests without changing the PC/TV scope or D-pad contract.
