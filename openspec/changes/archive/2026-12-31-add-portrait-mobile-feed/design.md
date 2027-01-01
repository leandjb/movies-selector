# Design

## Context

See `proposal.md`. In the current implementation:

- Mobile is detected with `@media (orientation: landscape) and (max-width: 900px)`, which applies the 16:7 crop and hides labels.
- `@media (max-width: 640px), (orientation: portrait) and (max-width: 900px)` hides the board and shows `#rotate-landscape`.
- Details is a side column (`#details-panel`) controlled by `DetailsPanelController`.

After the earlier changes:

- the board sizing model comes from `stabilize-board-geometry`;
- the card layout comes from `redesign-movie-card`;
- the Details header, Watch states, page reading, and popover come from `refine-details-panel` and `fix-country-selector-full-list`;
- the Close routes and focus recovery come from `harden-dpad-focus`.

The MODIFIED blocks in this change's specs restate requirement text as it reads after `polish-board-controls` and `stabilize-board-geometry` are archived. Scenario names are kept verbatim because a MODIFIED block replaces the whole requirement. Where an inherited scenario name no longer describes its content, the content is authoritative.

## Goals / Non-Goals

**Goals:**
- A portrait-first phone and tablet experience built from the same controllers as PC and TV.
- Removal of the broken landscape mobile branch.
- Rotation that never loses state.

**Non-Goals:**
- The winner modal's portrait layout. `redesign-winner-reveal` owns it.
- New gestures beyond tap and scroll, such as swipe-to-vote or long-press.

## Decisions

### D1. Layout mode from orientation only

`LayoutModeController` (strict TypeScript class with injected `window`) derives one of three modes from `matchMedia`:

```
  portrait                              -> "feed"
  landscape and height <= 500px         -> "upright-notice"
  landscape and height  > 500px         -> "board"
```

It writes `data-layout` on the shell. CSS keys every layout rule on `data-layout` instead of width breakpoints. Every `max-width: 900px` and `max-width: 640px` board rule is deleted.

### D2. Feed geometry

```
  390x844
  +------------------------------+
  | [x Clr] (-) [4] (+) [4 left] |   top bar (48px controls)
  +------------------------------+
  |    +--------------------+    |
  |    |   poster 2:3       |    |   card width = min(column, (H - chrome) x 2/3 + pad)
  |    +--------------------+    |   centered card = selected (scroll-snap center)
  |    Title        [TMDB][yr]   |
  |    +--------------------+    |   next card peeks
  +------------------------------+
  | [+ Add] [i] [-] [0] [+]      |   bottom bar
  +------------------------------+
```

The column is capped at 520px. Snapping uses `scroll-snap-type: y mandatory` with `scroll-snap-align: center`. Selection updates from an `IntersectionObserver` callback, which Chromium 79 supports, debounced until scrolling ends.

### D3. The card back reuses the single Details panel

```
   FRONT                       BACK (same #details-panel, moved over the card)
  +----------+   flip 180deg  +--------------------+
  |  poster  | -------------> | [Watch][About] (x) |
  |          |                | Title (2 lines)    |
  +----------+                | body (page read)   |
                              | [plate] [source]   |
                              | ------------------ |
                              | [Remove from board]|
                              +--------------------+
```

`CardFlipController`:

1. measures the selected card's rectangle;
2. positions `#details-panel` over it (fixed size, `backface-visibility: hidden`) and runs a CSS 3D rotation;
3. hands focus to `DetailsPanelController.open()`.

The front is `inert` while the back is shown, and reduced motion swaps the rotation for opacity. There is exactly one panel element, so every ID, controller, and test from the side-panel mode applies unchanged. `Remove from board` is rendered only in feed mode.

Alternatives considered:

- **A second Details markup inside each card.** Rejected: duplicate IDs and doubled code.
- **A full-screen sheet.** Rejected by the owner, because it loses the feed context.

### D4. Rotation preserves state

The mode switch never re-renders board state. When the mode changes to `upright-notice`, the controller stores whether a card back was open and restores it when the mode returns to `feed`. Selection and votes are already persistent.

### D5. Bars in feed mode

The existing `Navbar` and `CommandRail` elements are rearranged with feed-mode CSS. No duplicate controls are created. Clear all moves into the top bar's left region and Remove is hidden from the rail, using `[data-layout=feed]` rules. The brand is hidden in feed mode; it remains in the document title.

## Risks / Trade-offs

- **[Risk] Scroll-snap and `IntersectionObserver` differ between WebKit and Chromium.** → End-to-end touch journeys run in both engines.
- **[Risk] 3D transforms flicker on low-end devices.** → Reduced motion falls back to a cross-fade, and the flip lasts 300ms or less.
- **[Risk] Users miss that a tap flips the card.** → The bottom-bar Details button stays as a visible affordance.
- **[Trade-off] Landscape phone users must rotate.** → The owner accepted this to keep two layouts instead of three.
