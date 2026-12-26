# Spec Delta

## ADDED Requirements

### Requirement: Landscape shell is operable without a pointer
Every board action SHALL be reachable and operable with D-pad-equivalent arrow keys, Enter, Escape, and keyboard Tab without hover, drag, click-only menus, or right-click context actions.

#### Scenario: Entire board flow works without a pointer
- **WHEN** a visitor selects cards, votes, opens Details, closes Details, adds movies, and removes a card using only keyboard events
- **THEN** every action completes and focus remains visible at each step

#### Scenario: Empty state remains reachable
- **WHEN** the board is empty
- **THEN** Add movies receives a valid focus path and the disabled board actions are skipped

### Requirement: D-pad focus order matches visual geometry
Spatial navigation SHALL follow the rendered row and zone order. Left and Right SHALL move horizontally within a rail, Up and Down SHALL move between the top bar, carousel, details panel, and bottom rail, and no off-screen node SHALL receive focus.

#### Scenario: Bottom rail follows visual order
- **WHEN** focus is on the left side of the bottom rail and Right is activated
- **THEN** focus advances to the next visible action in visual order

#### Scenario: Details focus stays in visible content
- **WHEN** the Details panel is open
- **THEN** keyboard focus does not land on a carousel item hidden by the panel unless the panel is closed

### Requirement: Dialogs support one consistent navigation direction
Multi-step Add, Import, Budget, Winner, and confirmation surfaces SHALL expose one active vertical choice list or one horizontal action row at a time. Enter SHALL activate, Back or Escape SHALL return one level, and focus SHALL be trapped only while a modal is active.

#### Scenario: Add dialog choices are keyboard ordered
- **WHEN** the Add movies dialog opens
- **THEN** focus starts on the first full-row choice and Up/Down moves through the remaining choices

#### Scenario: Confirmation row is symmetric and safe
- **WHEN** a destructive confirmation is displayed
- **THEN** equal-size actions are reachable by Left/Right and the initial focus is the non-destructive option

### Requirement: Red destructive controls remain accessible
Remove and Clear all SHALL communicate destructive meaning through text, accessible name, and color without relying on red alone. Their normal, hover-equivalent, pressed, disabled, and focused states SHALL meet contrast requirements.

#### Scenario: Destructive control is not color-only
- **WHEN** a screen reader or monochrome display presents Remove
- **THEN** the full accessible name and visible label identify the destructive action without color

#### Scenario: Destructive focus contrast passes
- **WHEN** Remove or Clear all is focused over glass and the SVG ground pattern
- **THEN** text, border, and focus outline meet AA contrast thresholds

### Requirement: Portrait mode provides an actionable landscape instruction
At unsupported portrait sizes, the application SHALL provide a legible instruction to rotate the device and SHALL NOT expose clipped or partially reachable board actions behind it.

#### Scenario: Portrait viewport is detected
- **WHEN** a portrait PC-style or phone viewport falls below the landscape support threshold
- **THEN** the page shows a rotate-to-landscape state and all primary board interactions are withheld until a supported landscape state is available
