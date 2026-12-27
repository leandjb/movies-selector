# Spec Delta

## ADDED Requirements

### Requirement: Compact rail controls preserve an accessible focus path
Icon-only controls SHALL retain English accessible names, tooltips, native disabled state, and visible focus. Keyboard and D-pad navigation SHALL follow the same control order as the icon-plus-label layout.

#### Scenario: Compact top and bottom rails are keyboard operable
- **WHEN** the board renders in Mobile landscape with icon-only controls
- **THEN** Tab and D-pad navigation reach every enabled control in the same logical order as PC
- **AND** the focused control has a visible indicator

#### Scenario: Disabled full-board Add is skipped safely
- **WHEN** the board contains nine cards
- **THEN** the disabled `Add movies` control is not activated or announced as available
- **AND** navigation moves to the next enabled command

### Requirement: Sticky rails and footer remain accessible at supported viewports
The one-row rail and footer composition SHALL be proven in real-browser automation for PC, TV ultrawide, and Mobile landscape. The document SHALL NOT overflow horizontally, and controls MUST remain fully contained in their rail regions.

#### Scenario: Supported landscape matrix has no overflow
- **WHEN** each supported landscape viewport opens the board
- **THEN** top bar, bottom bar, and footer fit without document-level horizontal overflow
- **AND** no focused control is clipped outside its region

#### Scenario: Footer stays below the bottom rail
- **WHEN** the board reaches its lower boundary
- **THEN** the footer occupies a single row below the bottom rail
- **AND** it does not overlap an interactive control

### Requirement: Responsive shell states meet contrast requirements
Primary yellow, disabled, muted footer, compact icon-only, and readiness states SHALL meet the WCAG 2.2 AA contrast contract over rendered glass and opaque fallback surfaces.

#### Scenario: Responsive shell contrast is measured
- **WHEN** pixel-sampled contrast tests inspect each responsive shell state
- **THEN** normal text and focus/non-text boundaries meet their applicable AA thresholds

#### Scenario: Reduced transparency keeps the compact shell legible
- **WHEN** reduced transparency is active
- **THEN** rails, controls, card crop, panel, and footer use opaque or text-safe surfaces without contrast regressions
