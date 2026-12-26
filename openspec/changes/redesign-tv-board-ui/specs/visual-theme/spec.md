# Spec Delta

## MODIFIED Requirements

### Requirement: Layout is symmetric
The landscape board SHALL use a horizontal carousel of equal-height cards and equal gaps, showing three cards by default and up to five when the available width permits. Opening the Details panel SHALL reduce the carousel to the greatest valid count that fits, with at least two cards when both surfaces are visible. The top status bar and bottom three-zone command rail SHALL keep symmetric padding, alignment, borders, and radii; portrait viewports SHALL show a rotate-to-landscape state rather than a squeezed mobile grid.

#### Scenario: Board columns are equal
- **WHEN** a landscape viewport renders a board with at least three movies
- **THEN** three equally sized poster-first cards are visible with equal horizontal gaps

#### Scenario: Board steps down on narrow viewports
- **WHEN** the supported landscape width falls below the 3-card target and the board is not in portrait rotation mode
- **THEN** the carousel shows two equally sized cards rather than compressing them below the minimum readable width

#### Scenario: Ultrawide carousel uses available width
- **WHEN** a 21:9 or wider viewport has enough space for more than three cards
- **THEN** the carousel shows up to five cards without shrinking below the minimum readable card width

#### Scenario: Details reflows instead of covering cards
- **WHEN** the Details side panel opens on a 16:9 viewport
- **THEN** the carousel shows two equally sized cards beside the panel without overlapping it

#### Scenario: Portrait view requests landscape use
- **WHEN** the viewport is portrait and below the supported landscape threshold
- **THEN** the page shows a rotate-to-landscape message instead of rendering a compressed multi-card board

#### Scenario: Rails remain symmetric
- **WHEN** the top and bottom command surfaces render
- **THEN** their outer padding, borders, corner radii, and zone alignment follow one shared symmetric geometry

## ADDED Requirements

### Requirement: Decorative SVG pattern preserves legibility
The orange ground SHALL include one original, local SVG pattern with large octagonal geometry, thick strokes, low orange-gradient opacity, and no interactive or animated behavior. The pattern MUST remain decorative and MUST NOT lower glass text contrast below WCAG 2.2 AA.

#### Scenario: Pattern is decorative
- **WHEN** the board renders
- **THEN** the SVG pattern is hidden from assistive technology and cannot receive pointer or keyboard focus

#### Scenario: Pattern remains subtle
- **WHEN** the pattern is sampled behind the brightest content pane
- **THEN** text and non-text UI contrast still meet the accessibility thresholds

#### Scenario: Pattern respects reduced transparency
- **WHEN** the visitor prefers reduced transparency
- **THEN** the page uses the opaque pane fallback and suppresses or substantially reduces the pattern layer

#### Scenario: Pattern is local and bounded
- **WHEN** the page is built and loaded
- **THEN** the pattern is a static local asset built from one reusable SVG pattern rather than external or user-controlled markup

### Requirement: Destructive controls share button geometry
Remove and Clear all SHALL use red destructive styling while preserving the same height, radius, typography, padding family, spacing, and focus geometry as peer controls.

#### Scenario: Remove aligns with selected-card actions
- **WHEN** the selected-card rail renders
- **THEN** Remove occupies the same row and uses the same dimensions as Details and vote controls

#### Scenario: Destructive focus remains visible
- **WHEN** Remove or Clear all receives keyboard or D-pad focus
- **THEN** the red control also shows the shared non-color focus outline

#### Scenario: Clear all remains secondary
- **WHEN** Clear all renders in the board zone
- **THEN** it is visually destructive but does not inherit the primary gold CTA fill
