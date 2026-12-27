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
