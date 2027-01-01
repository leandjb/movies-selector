# Design

## Context

See `proposal.md`. The relevant current styles are in `src/styles/components.css` and `src/styles/layout.css`:

- Dark recipe: `.command-rail__button`, `.command-rail__count`, `.modal__choice`, `.badge`, and `.readiness` (all on `--well`).
- Light recipe: `.budget__btn`, `.details-panel__tabs button`, `.provider-chip`, `.details-panel__source`, `.details-panel__trailer`, `.modal__x`, and `.details-panel__duration-chip`/`__genre-chip` (all on `--control-fill`).
- Opaque fallback: `.watch-availability__country-control`, `.watch-availability__retry`, and `.details-panel__close` (on `--pane-fallback`).
- Layout: the brand region uses `justify-self: start`. The rail's add and clear regions use `flex-start` and `flex-end`.

## Goals / Non-Goals

**Goals:**
- One affordance rule that a visitor learns once: dark means pressable, light means information.
- Exact symmetry between the top bar and the bottom rail.
- Reuse of existing tokens only.

**Non-Goals:**
- Card, Details, winner, and mobile layouts. Later changes own them and apply this rule to the elements they introduce.
- New tokens or palette changes.

## Decisions

### D1. Mapping of existing elements

| Element | Category | Recipe after this change |
|---|---|---|
| Rail buttons, Voters (-)/(+), Add choices, Close (x) on modals and Details | interactive | dark |
| Details tabs (unselected), provider chips, "Open on TMDB", "Watch trailer" | interactive | dark |
| `#country-control`, Retry | interactive | dark (replaces `--pane-fallback`) |
| Selected tab, Add movies, Show winner (ready) | active / primary | gold (unchanged) |
| Year and score badges, rail vote count, Voters value, duration and genre chips | informational | light |
| Readiness while disabled ("X votes left") | informational | light |
| Clear all, Remove | destructive interactive | red danger recipe (unchanged) |

The red danger recipe stays as a third interactive variant, as already specified by "Destructive controls share button geometry".

### D2. How the rule is enforced

A unit guard in `tests/unit/interactive-recipes.test.ts` parses the built CSS and the rendered DOM produced by the existing Container API harness. It classifies elements by role: `button`, `a[href]`, `[role=tab]`, and `[role=option]` count as interactive, and listed informational classes count as informational. It asserts each element's resolved background token. The accessibility geometry and contrast suites prove the rendered result inside `browser-test`.

Alternative considered: a lint over CSS selectors only. Rejected because it cannot see the role of the element that a class lands on.

### D3. Symmetric bars

Both surfaces keep `grid-template-columns: 1fr 2fr 1fr` and the same width variable. Every region uses `justify-content: center`. The brand region drops `justify-self: start`. Region separators stay as borders on the inner region edges.

### D4. The Voters stepper reuses the rail stepper

The `.budget__btn` rules are replaced by the rail vote-stepper recipe (64x56 dark, 48x48 compact). The value becomes an informational chip, like the rail count after D1. The label becomes `VOTERS` in the existing Label style. The header grows by about 5px, and the next change (`stabilize-board-geometry`) measures that height.

## Risks / Trade-offs

- **[Risk] Darker chips over the dark glass reduce separation from the pane.** → The `--control-border` keeps a visible edge, and the pixel contrast audit covers every recipe.
- **[Risk] The Impeccable detector flags the denser dark surfaces.** → Any exception is added to `.impeccable/config.json` with a recorded reason, as `AGENTS.md` requires.
- **[Trade-off] Existing contrast and geometry snapshots must be updated.** → They are updated in the same tasks that change each recipe.
