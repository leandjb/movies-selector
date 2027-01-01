# Design

## Context

See `proposal.md`. In the current implementation:

- `CountrySelectorController.render()` slices `regions[start, start + MAX_VISIBLE_COUNTRY_ROWS]` around the active index, then rebuilds the list on every move.
- The selector is `position: absolute; max-height: 12rem` inside the Watch body.
- A document-level `keydown` listener handles Up, Down, Enter, Escape, Back, and letters, and ignores Left and Right.
- The Details controller already ignores keys while the popover is open (`isCountryPopoverOpen()`).

After `stabilize-board-geometry` and `refine-details-panel`, the Watch body has a fixed height and starts with the full-width country control.

## Goals / Non-Goals

**Goals:**
- Every region reachable by every input method.
- No change to region sourcing, persistence, or provider refresh.

**Non-Goals:**
- Filtering or search fields.
- Left and Right jumps by letter or by page. The owner rejected both.
- The mobile card-back presentation. `add-portrait-mobile-feed` reuses this popover.

## Decisions

### D1. Render once, move the active option

The list is rendered once when the popover opens: up to 250 `li[role=option]` elements, keyed by ISO code. Moving the active option changes only `aria-selected`, `tabindex`, and focus, then calls `scrollIntoView({ block: "nearest" })` with `scroll-padding` large enough for the 3px focus ring. The DOM size stays bounded by `MAX_COUNTRY_ROWS`, which satisfies `resource-limits`. `MAX_VISIBLE_COUNTRY_ROWS` is deleted from `LimitPolicy`, so no duplicate limit remains.

Alternatives considered:

- **Virtual scrolling with a spacer.** Rejected as fragile with touch momentum and on Chromium 79, and unnecessary for 250 nodes.
- **Native `<select>`.** Rejected by the owner: a closed select changes its value with Up and Down in desktop Chromium, which conflicts with Details navigation, and its popup cannot be styled.
- **Filter combobox.** Rejected: it needs the on-screen keyboard on TV and conflicts with text-field arrow ownership.

### D2. The popover fills the Watch body

```
  +-----------------------------+
  | [Watch][About]          (x) |   fixed header (unchanged)
  | Harry Potter and the ...    |
  +-----------------------------+
  | Choose country              |   heading
  |  Canada                     |
  |  Chile                      |
  |  Colombia               *   |   current country centered on open
  |  Costa Rica                 |
  |  ...  (native scroll)       |
  +-----------------------------+
  | [ Open on TMDB ]            |   fixed footer (unchanged)
  +-----------------------------+
```

The selector is positioned with `inset: 0` inside the Watch body region. On open, the list scrolls the active option to the center. The overlay uses the opaque control surface already required by "Country selector is a pane-safe control".

### D3. Explicit inert lateral keys

The selector's key handler consumes `ArrowLeft` and `ArrowRight` with `preventDefault()` and `stopPropagation()`. That makes inert behavior an encoded rule rather than an accident of other handlers.

## Risks / Trade-offs

- **[Risk] Reaching Zambia from Colombia takes about 28 presses on a remote without letter keys.** → The owner accepted this to avoid lateral shortcuts.
- **[Risk] 250 nodes slow down low-end TVs.** → The nodes are rendered once per open with plain text only. A Chromium 79 journey measures the open time against the existing interaction budget.
