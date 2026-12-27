# Spec Delta

## ADDED Requirements

### Requirement: Focus indication stays within control geometry
The shared focus indicator SHALL remain complete on all four sides without crossing a neighboring control or being clipped by an overflow, modal, carousel, list, or panel boundary.

#### Scenario: Adjacent controls are focused
- **WHEN** browser automation focuses either of two adjacent controls
- **THEN** the focused indicator is visible on all four sides and does not paint over the neighboring control

#### Scenario: Edge-aligned control is focused
- **WHEN** a first or last control inside a scroll or overflow container receives focus
- **THEN** all four indicator edges remain visible within the supported viewport

### Requirement: First-load keyboard activation is pointer independent
The first keyboard or D-pad activation SHALL reach and activate the declared initial target without depending on pointer state.

#### Scenario: Enter activates the first target
- **WHEN** a supported landscape board loads and the visitor presses Enter once
- **THEN** the initial target's documented activation completes and focus remains visible

