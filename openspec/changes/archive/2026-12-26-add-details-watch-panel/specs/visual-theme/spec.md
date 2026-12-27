# Spec Delta

## ADDED Requirements

### Requirement: Details panel preserves board geometry
The Details panel SHALL be a glass pane aligned to the right edge of the board workspace. Opening it SHALL reflow the carousel into the remaining width and SHALL not cover or nest over a card pane.

#### Scenario: Panel has a dedicated region
- **WHEN** Details is open
- **THEN** cards remain in a separate carousel region and no card is obscured by the panel

#### Scenario: Panel geometry is symmetric
- **WHEN** the panel renders
- **THEN** its four borders, radii, and outer padding follow the existing glass-pane rules

### Requirement: Provider chips use text-only hierarchy
Streaming and Rent providers SHALL use equal-height text chips or rows with provider names and no provider logos. Category headings and chips SHALL remain legible over the glass pane and SVG pattern.

#### Scenario: Provider categories align
- **WHEN** both Streaming and Rent have results
- **THEN** each category uses a stable heading and aligned chip grid

#### Scenario: Long provider name wraps safely
- **WHEN** a provider name is longer than a single chip row
- **THEN** the name wraps or truncates with an accessible full label without changing neighboring chip geometry

### Requirement: Country selector is a pane-safe control
The closed country selector and open region list SHALL use opaque wells or control fills, symmetric borders, and visible focus without nested glass panes.

#### Scenario: Country list opens
- **WHEN** the selector opens
- **THEN** its list uses a control surface nested inside the panel rather than a second backdrop-filter pane

#### Scenario: Provider contrast passes
- **WHEN** the panel is displayed over the brightest ground and SVG pattern sample
- **THEN** headings, country labels, provider chips, and focus outlines meet AA thresholds
