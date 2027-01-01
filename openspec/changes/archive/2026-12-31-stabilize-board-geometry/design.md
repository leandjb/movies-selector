# Design

## Context

See `proposal.md`. Current implementation:

- `calculateVisibleCount()` in `src/scripts/carousel.ts` picks the count from carousel width alone, with a 280px minimum.
- Cards use `flex: 0 0 calc((100% - gaps) / var(--visible-count))`.
- The workspace grid switches to `minmax(0, 1fr) minmax(18rem, 34%)` when Details opens. The panel uses `height: 100%` inside an `auto` row, so its max-content height contributes to the row up to `calc(100vh - 8rem)`.
- The shell is 1120px below 1800px viewport width and 2200px at or above it.

These values were measured in the built site with the pinned Chromium image: a 9-card board with closed and open Details, plus a 30-paragraph About overview.

## Goals / Non-Goals

**Goals:**
- Identical card geometry and rail position across every Details state.
- One sizing model for every PC and TV viewport, with no hard-coded breakpoints.
- Automated proof across 16:9, 16:10, and 21:9.

**Non-Goals:**
- Card internals (badges, slot number, title clamp). `redesign-movie-card` owns them.
- Details internals (header, Watch, attribution). `refine-details-panel` owns them.
- Mobile layout. The existing Mobile landscape branch stays until `add-portrait-mobile-feed` replaces it.

## Decisions

### D1. Height-first sizing model

The model is computed in `CarouselController` on load, on resize, and when the header or rail size changes. It uses measured header and rail heights, not constants.

```
  H      = viewport height - header block - rail block - vertical gaps
  w_h    = (H - card chrome) / 1.5 + card padding        (2:3 poster)
  t      = min(w_h, 780)
  S      = min(viewport width - 2 x gutter, 2400) - carousel padding
  N      = clamp(floor((S + gap) / (t + gap)), 3, 5)
  w      = min(t, (S - gap x (N - 1)) / N)
  shell  = N x w + gap x (N - 1) + carousel padding       (centered)
  Details open: panel = w, visible = N - 1, w unchanged
```

The controller writes `--card-width`, `--visible-count`, and `--shell-width` as CSS custom properties. Chromium 79 supports custom properties. The existing padding-top fallback covers the missing `aspect-ratio`.

The card chrome reserves two title lines, so a long title never changes the height (see `redesign-movie-card`).

Estimated results (±20px):

| Viewport | N | Card | Panel share |
|---|---|---|---|
| 1366x768 | 3 | 319 | 32% |
| 1920x1080 | 3 | 498 | 32% |
| 1440x900 | 3 | 378 | 32% |
| 2560x1080 | 4 | 498 | 24% |
| 2560x1440 | 3 | ~719 | 32% |
| 2560x1600 | 3 | 780 | 32% |

Alternatives considered:

- **Keep a fixed 34% panel.** Rejected because the panel is unrelated to card size, which is the original bug.
- **Panel spanning two slots.** Rejected by the owner.
- **Drawer over the cards.** Rejected by `DESIGN.md` ("never covers cards").

### D2. The panel never contributes to the row height

The panel takes its height from the row instead of its content. It is positioned absolutely inside its grid cell, which stretches to the card row, with `inset: 0` and `overflow: hidden`. The active body keeps `min-height: 0` and internal scrolling.

Alternative considered: `contain: size` on the panel. Rejected because the Chromium 79 floor support needs verification, while absolute positioning is universally supported.

### D3. Anchored rail and centered row

The board shell becomes a column grid: header, workspace (`1fr`), rail. The shell's minimum height is `100vh` minus the safe insets. The workspace centers the card row with `align-content: center`. When content is taller than the viewport, the rail falls back to `position: sticky; bottom`, but D1 prevents that case on supported viewports.

### D4. Poster size variants

`posterUrl()` gains a `w780` variant builder. `MovieCard` renders:

- `srcset="…/w500… 500w, …/w780… 780w"`;
- `sizes="var(--card-width)"`, applied as a resolved pixel value, because `sizes` cannot read custom properties.

The board script sets `sizes` from the computed card width after each reflow. IMDb and fallback posters keep a single `src`.

### D5. Geometry matrix as an accessibility suite

`tests/a11y/geometry-matrix.test.ts` iterates over the 13 viewports. For each one it measures, with Details closed, Details open (Watch), and Details open (About, 30 paragraphs):

- card rectangles;
- panel rectangle;
- rail rectangle;
- top bar width;
- region centers;
- document scroll width.

A Chromium 79 journey in `tests/e2e/` repeats the measurements at 1280x720 and 1920x1080 under `E2E_ENGINE=chromium79`.

## Risks / Trade-offs

- **[Risk] Header or rail heights change through later changes and invalidate the estimates.** → The model reads measured heights, and the matrix proves behavior, not constants.
- **[Risk] At 1280x720 the derived card (~287px) is narrower than the previous 18rem panel minimum.** → The panel equals one card slot by specification. Later Details changes prove readability at that width.
- **[Risk] Resize loops when CSS variables change the header height.** → Reflow is debounced and recomputes only when the measured inputs change.
- **[Trade-off] Tall 16:10 screens at device pixel ratio 1 (for example 2880x1800) keep about 150px of balanced space per side.** → This is accepted: the 780px cap protects poster sharpness.

## Migration Plan

Behavior change only. Saved boards, votes, and storage keys are unaffected. Rollback is reverting the change.
