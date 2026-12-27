# Spec Delta

## ADDED Requirements

### Requirement: Details TV geometry is focus-safe
The Details workspace SHALL keep panel and carousel focus targets within their own visible regions at 16:9, 1800p, and 4K landscape sizes.

#### Scenario: Enter opens Details on TV
- **WHEN** Enter is activated on a selected card at a supported TV viewport
- **THEN** the right-side panel opens, focus enters the panel, and no focused control is hidden beneath the carousel or panel boundary

#### Scenario: Back closes TV Details
- **WHEN** Back or Escape closes the panel at the tab level
- **THEN** focus returns to the still-visible selected card or its surviving Details action

*** Add File: /home/leandb/node/movies-selector/openspec/changes/refine-details-panel-surface/specs/visual-theme/spec.md
# Spec Delta

## ADDED Requirements

### Requirement: Details placement has a selector-independent state
The board workspace SHALL render its two-column Details state consistently in every supported browser, including Smart-TV browsers without relational-selector support.

#### Scenario: Relational selector is unavailable
- **WHEN** Details is open in a supported browser that does not implement relational selectors
- **THEN** the workspace still renders the carousel and panel as separate non-overlapping right-side columns

### Requirement: Detail and carousel surfaces remain separate
The panel's border and shadow SHALL NOT cover a movie-card boundary, and the carousel's cards SHALL NOT paint beneath the panel.

#### Scenario: Geometry is sampled at panel boundary
- **WHEN** browser automation compares the last visible card and panel rectangles
- **THEN** the carousel gap remains non-negative and the panel does not intersect the card
