# Spec Delta

## ADDED Requirements

### Requirement: Board Details opens in a side panel
Activating Details for a selected board movie SHALL open a right-side Details panel without navigating away from the horizontal board. The selected movie SHALL remain visible and the panel SHALL present Watch, About, and Links views.

#### Scenario: Details opens for selected card
- **WHEN** the visitor activates Details on a selected board card
- **THEN** the board remains mounted, the selected card stays visible, and the panel opens for that movie

#### Scenario: Panel tabs change content
- **WHEN** the visitor changes between Watch, About, and Links
- **THEN** only the panel content changes and the carousel selection remains stable

#### Scenario: Panel closes with Back
- **WHEN** Back or Escape is activated in the panel
- **THEN** the panel closes and focus returns to the originating selected card or Details action

### Requirement: Direct Details routes remain addressable
The existing `/movie/` route and its IMDb or TMDB query forms SHALL remain valid for bookmarks, external links, and direct title access. A direct route SHALL be able to render full details without requiring a mounted board carousel.

#### Scenario: Direct IMDb route remains valid
- **WHEN** a visitor opens a valid `/movie/?id=...` URL
- **THEN** the existing direct Details page renders its available TMDB and IMDb data

#### Scenario: Direct TMDB route remains valid
- **WHEN** a visitor opens a valid `/movie/?tmdb=...` URL with a configured TMDB key
- **THEN** the route resolves and renders the referenced title

### Requirement: Panel preserves board membership behavior
The side panel SHALL show whether the selected title is on the board and SHALL expose the same Add, On board, and Full board states used by direct Details.

#### Scenario: Selected board movie is present
- **WHEN** the selected title is on the board
- **THEN** the panel shows an On board state and does not add a duplicate

#### Scenario: Selected search detail can be added
- **WHEN** Details is shown for a valid title outside the board and the board has a free slot
- **THEN** the panel offers Add to board through the existing add pipeline

### Requirement: Panel reflows the carousel without losing selection
Opening or closing the panel SHALL recalculate the visible-card count and SHALL keep the selected title on screen.

#### Scenario: Details opens on 16:9
- **WHEN** the panel opens in a 16:9 viewport
- **THEN** the carousel shows two cards beside the panel, including the selected card

#### Scenario: Details opens on ultrawide
- **WHEN** the panel opens in a wide viewport
- **THEN** up to the configured maximum number of cards remains visible and the selected card keeps its insertion position
