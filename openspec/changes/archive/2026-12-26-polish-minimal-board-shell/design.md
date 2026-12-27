# Design

## Context

The board now has one sticky header and one command rail, but the budget still exposes a progress track, readiness uses slider-like visual movement, the page keeps a visible duplicate H1, and the footer remains a separate attribution surface. Shell key handling is split between cards and the command rail rather than one explicit spatial graph.

## Goals / Non-Goals

**Goals:**

- Reduce the shell to one top status surface, one carousel, and one command rail.
- Make budget and readiness easier to scan from TV distance.
- Add deterministic D-pad paths to every top-bar action.
- Preserve all voting and winner domain behavior.

**Non-Goals:**

- Change the vote budget range, persistence, tally, ties, or winner modal data.
- Redesign movie cards or their poster behavior.
- Rework network coordination or movie import.

## Decisions

### Footer removal and metadata

The footer markup, Data credits script, IMDb source link, TMDB logo surface, and visible author credit SHALL be removed. `BaseLayout.astro` SHALL express application name, description, data-source names, author, copyright, and required attribution through standard `<head>` metadata and structured data.

This is preferred to hiding the footer visually because hidden obsolete markup retains duplicate sources, scripts, and focus targets.

### Board naming

`Navbar.astro` SHALL stop rendering the visible board H1. `BoardShell.astro` SHALL use `aria-label="Movie shortlist"` or an equivalent stable accessible name instead of `aria-labelledby` pointing to removed content. The brand remains the visible page identity.

### Budget capsule

The budget SHALL be a single compound control:

```text
[ Vote budget  (-)  4  (+) ]
```

The progress container and fill SHALL be removed from markup, rendering, styles, and tests. The capsule uses a control fill and squircle-inspired corner recipe inside the glass header, not another glass pane.

### Readiness states

The fixed slot SHALL contain either passive `X votes left` text or a real `Show winner` button. Indicator travel, switch semantics, and progress-like decoration SHALL be removed. Width, height, and focus-space reservation stay stable.

### Spatial shell graph

The shell SHALL use explicit zones:

```text
brand / budget / readiness
           |
           v
        carousel
           |
           v
      command rail
```

Left/Right traverses controls within a zone. Up from a card reaches the nearest top-bar control; Down from a selected card reaches the command rail. Up from the command rail returns to the selected card. Top-bar controls SHALL support Left/Right and a Down exit. Readiness in its incomplete state is skipped because it is passive.

This is preferred to relying on browser Tab order because D-pad users need one stable spatial model and the winner appears dynamically.

## Risks / Trade-offs

- **[Dynamic winner control changes the top focus set]** -> Rebuild the visible top-zone controls after readiness changes without moving the active vote-control focus.
- **[Focus gutter competes with compact header space]** -> Reserve a shared gutter within the current fixed zones and keep label hiding only for Mobile landscape.
- **[Metadata changes external attribution visibility]** -> Verify the selected `<head>` representation satisfies the source terms before deleting visible attribution.
- **[Removing progress removes secondary feedback]** -> Keep the numeric budget, remaining-vote status, live announcement, and readiness state synchronized.

## Migration Plan

1. Add failing Arrange-Act-Assert tests for no footer, head metadata, no progressbar, no visual board H1, readiness transitions, D-pad winner reachability, and complete focus geometry.
2. Run the focused unit, integration, and Dockerized browser tests and observe the intended failures.
3. Remove footer/Data credits code and move the information to `<head>` metadata.
4. Refactor budget and readiness markup, rendering, and styles without changing voting domain logic.
5. Add the shell spatial graph and focus-gutter treatment.
6. Run focused suites, Impeccable detection, `astro check`, the Dockerized Playwright suite, and the full unit/integration suite.
7. Roll back by restoring the previous shell view while keeping domain vote state intact if the reference geometry cannot be proven.

## Open Questions

None. The exact standard metadata and structured-data fields SHALL be selected during implementation as long as all agreed attribution remains represented and acceptance tests can inspect it.
