# Design

## Context

See `proposal.md` for the motivation. The current shell uses separate width rules for the navbar and board rail, wraps controls at narrower widths, keeps budget editing in a modal, fixes Details to `27rem`, and places a verbose attribution footer below the board. Existing CSS already provides the glass, accent, radius, and contrast tokens needed for this change.

## Goals / Non-Goals

**Goals:**

- Establish one width and three-region geometry for the top and bottom rails.
- Keep all supported landscape viewports on one row with predictable icon/label collapse.
- Move budget editing and readiness into the top rail without changing vote-domain rules.
- Align Details height with the rendered card row.
- Keep Mobile landscape metadata visible through a compact poster crop.
- Reduce footer copy and visual prominence while retaining source attribution through a `Data credits` affordance.

**Non-Goals:**

- Change the 1-16 vote-budget domain.
- Redesign vote allocation, winner tally, tie-breaking, or persistence.
- Support portrait mobile beyond the existing rotate-to-landscape state.
- Introduce another accent, typeface, UI framework, or backend.
- Reorder the carousel or change its maximum card count.

## Decisions

### Shared shell width and grid

The top rail and command rail SHALL be children of a shared container recipe. A single max-width/custom-property set and the same three-column track definition SHALL own both rails. Region separators SHALL be decoration on the rail grid, not independent panes.

Keeping separate `max-width` and media rules was rejected because it created a measured width difference at PC and a second divergence at ultrawide.

### One-row compact mode

The rails SHALL remain `nowrap`. Wide viewports SHALL show icon and label; compact viewports SHALL hide only the visible label and keep `aria-label`, tooltip, and focus geometry. Region 2 MAY scroll internally at an extreme width, but the document SHALL NOT overflow and no control SHALL wrap.

Wrapping was rejected because it changes rail height and consumes viewport space used by movie cards.

### Budget and readiness view model

Budget controls SHALL render directly in the top rail. The existing vote state remains the source of truth, and a deterministic view model SHALL choose between passive remaining-vote content and the primary reveal action without changing vote logic.

The old readiness track and vote-budget modal were rejected because they duplicate state surfaces and create a focus transition that is not needed for a simple stepper.

### Card and panel geometry

The workspace grid SHALL stretch carousel and Details to the same row track. Details SHALL use `height: 100%` or equivalent intrinsic stretch plus `min-height`, never a fixed `27rem` outer height. The active panel body remains `minmax(0, 1fr)` with internal overflow.

Mobile landscape SHALL keep the full portrait artwork in normal card data but render it through a `16 / 7` crop and `object-fit: cover`. This preserves the poster source without forcing a tall card.

### Dialog and button recipes

The dialog surface SHALL use fixed header/Close behavior and an internally scrollable body. Add movies uses 40rem on PC and at most 45rem on TV ultrawide; Mobile landscape uses a near-viewport width with small gutters.

`Add movies` and `Show winner` SHALL reuse one primary button class. Vote buttons SHALL enlarge hit area independently from the primary width so the control hierarchy remains legible.

### Footer and attribution

The footer SHALL be a flat, one-row grid below the command rail with muted text:

```text
Add movies. Cast votes. Reveal the winner. | Movie data by [TMDB] [IMDb] | Developed by @leandjb · © 2026 · All rights reserved.
```

Full TMDB, IMDb, cors.dev, and provider disclosure SHALL live behind a discreet `Data credits` control. This preserves the required notice without putting legal prose beside primary actions.

## Risks / Trade-offs

- **[One-row regions become crowded on small landscape screens]** → Collapse visible labels before changing row structure; internally scroll Region 2 at the smallest supported width.
- **[A stretched panel may become very tall on full portrait cards]** → Use grid stretch plus active-body overflow so height follows cards without leaking content.
- **[A 16 / 7 crop may hide important poster faces]** → Use centered or upper-biased object position and keep title/year/score outside the image.
- **[Moving budget controls changes focus order]** → Add browser coverage for Tab and D-pad order before and after the readiness transition.
- **[Footer copy can hide required attribution]** → Keep a visible source mark plus a reachable `Data credits` disclosure and update docs/tests together.

## Migration Plan

1. Write failing geometry, state, keyboard, and accessibility tests first; observe red.
2. Implement the shared rail container and compact control recipes until shell tests pass.
3. Move the budget controls, remove the obsolete modal, and update readiness rendering until voting tests pass.
4. Stretch Details to card height and add the Mobile poster crop; run geometry and contrast suites.
5. Replace footer copy and source disclosure, then update `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, and `.impeccable/config.json` as required.
6. Run focused unit and integration tests, `pnpm exec astro check`, `pnpm test:integration`, `pnpm test:a11y`, `pnpm build`, impeccable detection, and strict OpenSpec validation.

Rollback SHALL restore the prior shell composition while retaining the vote and winner domain state model.

## Open Questions

None.
