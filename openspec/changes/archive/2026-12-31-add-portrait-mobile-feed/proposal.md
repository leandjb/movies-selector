# Proposal

## Why

Phones are held upright most of the time, yet the board demands landscape and shows a rotate prompt in portrait. The landscape mobile branch is also broken in measurement:

- Phones wider than 900px (915x412, 932x430, 960x411) receive the PC layout, with 2:3 cards about 700px tall inside a viewport about 410px tall.
- At 844x390 and 667x375, the 80px rail covers the card titles.
- Header and rail consume about 250px of a 375px viewport.
- 640x360 landscape shows the rotate prompt even though it is landscape.
- Opening Details shrinks the cards by 46-47%.

The owner chose to abandon landscape on phones in favor of a portrait feed with flip-to-Details cards.

## What Changes

- **Layout follows orientation:**
  - portrait viewports render a vertical card feed: phones, tablets, and rotated monitors;
  - landscape viewports at most 500px tall show a "Turn your phone upright to use the board." notice, which reuses the existing rotate component;
  - taller landscape viewports keep the PC and TV board.

  Votes, selection, and an open card back survive rotation.
- **Feed behavior:**
  - vertical scrolling with snap points, where the centered card is the selected card;
  - a tap on the centered card flips it to show Details on its back, and a tap on a peeking card only centers and selects it;
  - the flip animates in both directions and becomes a cross-fade under reduced motion;
  - the card flips back through Close, Back, Escape, or scrolling to another card.
- **The card back is the existing Details panel**, with the same DOM, IDs, and controllers, positioned over the card. It keeps the header, Watch states, country popover, page reading, and Close routes from the earlier changes. It adds a red **"Remove from board"** action, separated from the rest and without confirmation.
- **Bars:**
  - the top bar holds Clear all (with its confirmation dialog) in the left corner, the Voters stepper, and readiness or Show winner;
  - the bottom bar holds Add movies, Details, and the vote stepper;
  - all controls are 48px;
  - Remove leaves the bars and lives on the card back.
- **Tablets in portrait** use the same feed in a centered column at most 520px wide, and the bars share the column width.
- **Portrait cards show the full 2:3 poster.** Their size derives from the available height, the same principle as `stabilize-board-geometry`. The minimum supported portrait viewport is 360x640, with about 360x560 usable.
- **The landscape mobile branch is removed:** the 16:7 crop, the `max-width: 900px` landscape rules, and the `max-width: 640px` rotate rule.
- **The critical-journey matrix replaces the phone landscape journey** with a phone portrait journey. The landscape phone journey asserts the turn-upright notice instead.
- **Stale definitions are corrected** in `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `visual-theme`, `accessibility`, and `e2e-verification`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `visual-theme`: the layout, rail, and budget requirements describe the portrait feed. The landscape poster-crop rule is replaced by portrait card rules. New feed, flip, and bar requirements.
- `movie-details`: new card-back presentation of Details in portrait, with Remove from board.
- `spatial-navigation`: new keyboard and D-pad navigation rules for the portrait feed.
- `accessibility`: the portrait rotate instruction is replaced by the short-landscape turn-upright instruction.
- `e2e-verification`: the journey matrix and phone journeys move from landscape to portrait.

## Impact

- `src/scripts/board-page.ts`, `src/scripts/carousel.ts` (orientation mode and feed snapping), and a new `src/scripts/card-flip-controller.ts`.
- `src/components/BoardShell.astro`, `src/components/RotateLandscape.astro` (renamed copy), `src/components/DetailsPanel.astro` (Remove action), `src/components/Navbar.astro` and `src/components/CommandRail.astro` (portrait bars).
- `src/styles/layout.css` and `src/styles/components.css` (removal of mobile landscape rules, portrait feed).
- `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `tests/critical-journeys.json`.
- Tests: unit tests for the flip controller and orientation mode, jsdom integration tests, accessibility geometry for the portrait matrix, and end-to-end touch journeys in WebKit and Chromium.
