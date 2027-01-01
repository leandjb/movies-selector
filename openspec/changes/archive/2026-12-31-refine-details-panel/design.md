# Design

## Context

See `proposal.md`. In the current implementation:

- `DetailsPanel.astro` renders the title row with an absolute Close control, then the tabs.
- `WatchAvailability.astro` renders a visible label, `#country-control`, a visible `#watch-status`, Retry, two categories, and a text attribution.
- In `watch-panel-controller.ts`, `renderAvailability()` writes the same empty sentence to `#watch-status` that `renderCategory()` writes into each empty category.
- In `details-panel-controller.ts`, `handleBodyKey()` focuses the first visible control on Down regardless of scroll position. It scrolls only 48px when no control exists.
- `public/tmdb-logo.svg` (a stacked variant) exists but is unused. No JustWatch asset exists.

The panel width is one card slot (287px to 780px) from `stabilize-board-geometry`. The light informational recipe comes from `polish-board-controls`.

## Goals / Non-Goals

**Goals:**
- Zero header movement across titles and tabs.
- One visible sentence per state in Watch.
- Required attribution that is visible and reachable by every input.

**Non-Goals:**
- Close reachability by D-pad. `harden-dpad-focus` owns it.
- Country list rendering and popover size. `fix-country-selector-full-list` owns them.
- The mobile flip presentation. `add-portrait-mobile-feed` owns it.

## Decisions

### D1. Header layout

```
  +-----------------------------------+
  | [  Watch  ][  About  ]       (x)  |   row 1: tablist + Close
  | Harry Potter and the              |   row 2: h2, 2 reserved lines,
  | Philosopher's Sto...              |          -webkit-line-clamp: 2
  +-----------------------------------+
  | [# Colombia (CO)             v #] |   Watch body
```

The panel's `aria-labelledby` points to a visually hidden full-title node, so truncation never shortens the accessible name. About prepends the full title as plain text.

### D2. Watch state model

| State | Categories | Visible message | `#watch-status` (sr-only) |
|---|---|---|---|
| loading | both show "Loading…" | none | "Loading watch availability." |
| success | chips, or "None listed in this country." | none | "Watch availability updated." |
| error | hidden | one failure sentence and Retry | the same failure sentence |
| keyless | hidden | the keyless explanation | the keyless explanation |

The failure sentence lives in exactly one visible node. The status region repeats it only for assistive technology.

### D3. Country control

The control is a grid with two columns: the name (`min-width: 0`, ellipsis) and the code plus chevron (`auto`). The chevron is an inline SVG with `aria-hidden="true"`. The label element is deleted. `aria-label` is `Country: <name> (<ISO>)`, which contains the visible text, so it satisfies WCAG 2.5.3 Label in Name.

### D4. Attribution plate

```
  +----------------------------------------+
  | Data from [T] TMDB and [J] JustWatch.  |   light informational recipe
  | This product uses the TMDB API but is  |   marks: <img alt="" height=1em>
  | not endorsed or certified by TMDB.     |   each mark + name: white-space: nowrap
  +----------------------------------------+
```

- **Assets.** The two SVGs live under `public/attribution/`, served from the site's own origin. `SOURCES.md` records the official source URL of each file.
- **Detector exception.** The `.impeccable/config.json` exception is scoped to these two marks.
- **Repository guard.** A guard scans the provider rendering path to prove that no provider `logo_path` is ever used.

### D5. Page reading

`handleBodyKey` and `handleControlKey` share one function:

```
  next = next control in DOM order after the current position
  if next is fully inside the body viewport: focus(next)
  else if the body can scroll further: scrollBy(0.75 x clientHeight)
  else: focus(source action) or the tab
```

The function moves upward symmetrically. When it reaches scroll position zero going up, focus returns to the tab. Left, Right, Escape, and Back keep their current level semantics.

## Risks / Trade-offs

- **[Risk] Brand guidelines may restrict mark size or placement on dark plates.** → The marks render unmodified on the light informational plate. The owner confirms the guidelines outside automated proof (see the workflow follow-up in `tasks.md`).
- **[Risk] Hiding the status text visually removes context for sighted users in the error state.** → The error state always renders its own visible message (D2).
- **[Risk] Page reading needs more key presses for very long text.** → A 75% step balances overlap and speed, and the owner approved it.
