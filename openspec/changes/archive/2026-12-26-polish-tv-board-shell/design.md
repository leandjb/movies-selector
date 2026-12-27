# Design

## Context

The current landscape shell has a sticky site header plus a second sticky board status pane, compact controls, emoji decoration, and a winner button that is visible while blocked. See `proposal.md` and the visual, voting, and accessibility deltas for the required behavior.

## Goals / Non-Goals

**Goals:**

- Establish one stable top status surface.
- Make primary and secondary controls readable from a TV distance.
- Show the next valid action through an automatic readiness transition.
- Remove app-authored emoji and technical copy.
- Preserve visible focus, predictable D-pad flow, and contrast.

**Non-Goals:**

- Introduce a user-toggle setting for winner readiness.
- Add light/dark themes or a second accent color.
- Redesign the movie-card artwork or vote model.
- Localize the interface to Spanish.

## Decisions

### One board status bar

The board SHALL render one sticky glass status bar containing the wordmark, board count, voter control, and fixed-width readiness component. The previous separate site header SHALL not remain as a competing pane. The lower command rail keeps movie actions; the footer becomes compact text.

The alternative of widening the old header and status pane to match was rejected because duplicated status still creates two navigation surfaces and competes for viewport height.

### Automatic readiness component

The readiness component SHALL be a two-state visual track:

```text
INCOMPLETE                           COMPLETE
[ 3 votes left          (o) ]  ->   [ (o)          Show winner ]
```

The incomplete state SHALL render passive status copy and the completed state SHALL render a real button. The component SHALL NOT use `role="switch"`, a checkbox, or `aria-checked`, because a visitor cannot manually force the result.

State SHALL be derived from the vote budget and allocation after every vote, budget, movie failure, or removal update. A layout-stable width SHALL prevent the bar from shifting.

### Focus and live behavior

The vote control remains the focus owner when the last vote is allocated. A polite live region SHALL announce that the winner action is ready. The readiness button becomes reachable through the normal top-bar and D-pad route without automatic focus transfer.

The transition SHALL animate the indicator for approximately 180-220 ms and SHALL not run under reduced motion. It SHALL not alter the winner modal celebration.

### Text-first visual language

Application-authored UI SHALL contain no emoji or decorative pictograms. The wordmark, score, Close action, and fallback poster use English text. Functional `+` and `-` controls remain allowed because they represent direct actions.

The interface SHALL use Sora for actions and labels, Archivo for explanatory copy, the existing orange/gold glass tokens, and English plain-language strings.

### TV control scale

Primary text actions SHALL target 11-12rem minimum width, 3.5rem minimum height, and 1rem-1.1rem text. Secondary actions SHALL target 8.5-10rem and 3.25rem height. Compact controls SHALL be at least 3.2rem square with large text. Wrapping and zone overflow SHALL be handled by layout rather than truncating labels.

The alternative of forcing every control to one width was rejected because it wastes space on `+`, `-`, and Close and erases action hierarchy.

## Risks / Trade-offs

- **[Readiness visually resembles a switch]** -> Use a fixed component state, no checked semantics, and no click behavior until the winner button exists.
- **[Larger controls reduce carousel width]** -> Preserve the 16:9 and ultrawide budgets through wrapping in each rail zone and automated geometry tests.
- **[Subdued text loses contrast]** -> Use border/fill hierarchy instead of opacity and retain sampled contrast at 4.5:1.
- **[Motion distracts TV users]** -> Keep one short transition and disable it under reduced motion.
- **[Copy becomes terse but unclear]** -> Pair every state with a plain-English next action and test accessible names.

## Migration Plan

1. Add failing unit, integration, and a11y scenarios with Arrange-Act-Assert for the one-bar geometry, readiness transition, TV scale, English/no-emoji copy, footer, focus, contrast, and reduced motion.
2. Refactor the topbar view model to expose passive and actionable readiness states.
3. Recompose the Astro shell and footer, then reuse the command rail.
4. Apply larger recipes and no-emoji artwork.
5. Update `DESIGN.md`, `.impeccable/design.json`, and detector fixtures in the paired reference task.
6. Run focused tests, `pnpm exec astro check`, `pnpm test:integration`, `pnpm test:a11y`, `pnpm build`, impeccable detection, and strict OpenSpec validation.

Rollback SHALL restore the previous header/board status composition while retaining the stable vote and winner domain logic.

## Open Questions

None. Final width may adapt within the documented TV scale if geometry tests prove overflow; this SHALL NOT change the fixed-width readiness behavior or action hierarchy.
