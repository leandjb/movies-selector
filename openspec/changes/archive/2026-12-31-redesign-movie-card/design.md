# Design

## Context

See `proposal.md`. In the current implementation:

- `fillCard()` in `src/scripts/cards.ts` writes the title and the year badge.
- The score badge is hidden when `rating` is null, or when the source is not TMDB.
- "Selected" is a CSS `::after` pseudo-element at the card's top-right corner.
- The card height already accounts for two title lines through the sizing model in `stabilize-board-geometry`.

## Goals / Non-Goals

**Goals:**
- Stable card geometry regardless of title length or metadata availability.
- One gold marker per board.
- An accessible name that carries everything the badges show.

**Non-Goals:**
- Vote counters or actions on the card. The rail keeps owning them.
- The score source policy for adding titles. `redesign-winner-reveal` owns it.

## Decisions

### D1. Card layout

```
  +-----------------------+
  | [3 SELECTED]          |   slot badge: top-left, over the poster
  |                       |
  |      poster 2:3       |
  |                       |
  +-----------------------+
  | Harry Potter and the  |   title: 2 reserved lines, ellipsis
  | Philosopher's Sto...  |
  |      [TMDB 7.9][2001] |   badge row: anchored bottom-right
  +-----------------------+
```

The meta region is a two-row grid:

- the title row uses `-webkit-line-clamp: 2` with a fixed `2lh`-equivalent height (Chromium 79 supports `-webkit-line-clamp` with `display: -webkit-box`);
- the badge row uses `justify-content: flex-end`.

### D2. The slot badge replaces the pseudo-element

The `::after` "Selected" marker is removed. The slot badge is a real element in the template (`.menu__slot`), filled with the one-based index and updated in the same pass as `aria-selected`. It is `aria-hidden="true"`.

### D3. Accessible name

`fillCard()` sets `aria-label` from the slot, the board size, the full title (or the loading or unavailable text), the year or `No year`, and the score or `No score`. The badge row is `aria-hidden="true"`. The existing `sr-only` "TMDB score" span is removed because the label replaces it.

### D4. Score text

The badge shows `TMDB <score>` only for TMDB-sourced ratings and `No score` otherwise. IMDb fallback metadata never carries a score.

## Risks / Trade-offs

- **[Risk] An `aria-label` on a `role=option` overrides child text.** → That is intended: every child is decorative or duplicated. The axe and keyboard suites verify the name.
- **[Risk] Line clamping behaves differently in Chromium 79.** → The Chromium 79 end-to-end journey asserts equal card heights with a four-line title.
- **[Trade-off] Truncated titles hide words visually.** → The full title is in the accessible name and in Details.
