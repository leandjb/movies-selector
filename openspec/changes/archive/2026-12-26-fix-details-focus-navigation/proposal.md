# Proposal

## Why

When keyboard or D-pad focus enters a Details tab body, Up and Down are consumed as scroll commands at every position and the body provides no spatial exit. A global Back/Escape listener can then skip the panel's internal navigation level, making the scroll area behave like a focus trap.

## What Changes

- Details navigation SHALL use three explicit focus levels: tabs, active body, and controls inside the active body.
- Down from an active tab SHALL enter its body.
- Left or Right from the body SHALL return focus to the active tab.
- Up at the body's top scroll boundary SHALL return focus to the active tab.
- Back or Escape from a body or body control SHALL move up to the active tab without closing Details.
- A second Back or Escape from the active tab SHALL close Details and restore focus to the latest selected movie.
- Up and Down inside Watch or Links SHALL move through actionable controls before scrolling, and the active control SHALL scroll into view when needed.
- The panel SHALL own handled Back/Escape events so the document-level listener MUST NOT close Details during an internal transition.
- Open country popover navigation SHALL keep the highest priority: Back or Escape MUST first close the popover and return focus to the country control.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `accessibility`: Define a D-pad-equivalent focus hierarchy and explicit exits from every scrollable Details region.
- `movie-details`: Update the side-panel interaction contract so internal scroll, tab navigation, country selection, and panel close are distinct navigation levels.

## Impact

- `src/scripts/details-panel-controller.ts`, global panel-close listeners in `board-page.ts`, and active-body focus helpers.
- Details panel markup for descriptive focus-region names or hidden D-pad instructions.
- Unit, integration, and Chromium suites for About static scroll, Watch controls, Links controls, country popover cancellation, repeated Back, and focus return.
