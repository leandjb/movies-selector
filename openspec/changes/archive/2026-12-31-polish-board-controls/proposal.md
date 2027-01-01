# Proposal

## Why

The board's controls mix two surface styles with no rule:

- Interactive elements use either the dark `--well` recipe or the light `--control-fill` recipe. Examples: the rail vote buttons are dark, but the header budget buttons, the Details tabs, the provider chips, and "Open on TMDB" are light.
- Informational elements use the same recipes interchangeably. Examples: the year and score badges and the rail vote count are dark.

Users, especially TV users without hover, cannot tell what is pressable. Three more defects compound this:

- The budget label "Vote budget" does not say what the number means. The `voting` spec defines it as one vote per voter.
- The header brand and the rail's outer regions are aligned to the edges, although `visual-theme` already says that every region SHALL center its controls.
- The brand "Shortlist" uses an off-scale 1.1rem size.

## What Changes

- Add one design-system rule.
  - **Interactive elements** use the dark recipe: `--well` fill, `--control-border`, cream text, pointer cursor, complete gold focus ring. Interactive means it triggers, navigates, links, or changes state.
  - **Informational elements** use the light recipe: `--control-fill` fill, `--control-border`, cream text, no pointer, never focusable.
  - Primary actions and active states keep the gold accent.
  - Disabled interactive elements stay dark and dimmed.
  - The passive readiness text ("X votes left") is informational and uses the light recipe.
- Apply the rule to every existing element. The full mapping is in `design.md`.
- Rename the budget label to **"VOTERS"**. Its accessible names become "Fewer voters", "More voters", and "Set the number of voters". The migration toast uses the same term.
- The Voters stepper reuses the rail vote-stepper recipe: dark 64x56 buttons on PC and TV, a 48x48 compact size, and the value in a light informational chip.
- Make the top status bar and the bottom command rail share one width and three symmetric `1fr / 2fr / 1fr` regions. Every region centers its controls, including the brand region.
- The brand "Shortlist" uses the existing Title type style (Sora 800, clamp 1.5rem to 2rem).
- Correct the stale "Vote Budget dialog" definitions in `voting` and `shortlist-import`, and reconcile `DESIGN.md` and `.impeccable/design.json`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `visual-theme`: new interactive and informational recipe rule. Changed rail and status-bar symmetry (brand centered, shared width). Changed budget capsule (Voters label, shared stepper recipe). New brand type style.
- `voting`: the voter-count requirement drops the obsolete dialog and describes the top-bar Voters control.
- `shortlist-import`: the board-controls requirement drops the obsolete budget dialog scenario.

## Impact

- `src/components/BudgetControl.astro`, `src/components/Navbar.astro`, `src/components/CommandRail.astro`, `src/scripts/board-page.ts` (migration toast copy).
- `src/styles/components.css`, `src/styles/layout.css`. Tokens are not changed; existing tokens are reassigned.
- `DESIGN.md`, `.impeccable/design.json`, and `.impeccable/config.json` if a detector exception is needed.
- Tests: new unit recipe guard, integration copy tests, accessibility geometry and contrast tests in `docker compose run --rm browser-test`.
