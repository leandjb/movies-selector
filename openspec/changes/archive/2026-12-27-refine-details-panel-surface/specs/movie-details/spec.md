# Spec Delta

## ADDED Requirements

### Requirement: Details always occupies a dedicated right-side column
Opening Details in a supported landscape viewport SHALL place the panel in a right-side column and SHALL keep every visible movie card entirely inside the adjacent carousel region.

#### Scenario: Details opens at 16:9 Full HD
- **WHEN** the panel opens at a supported 1920 by 1080 viewport
- **THEN** the panel begins to the right of the carousel, no card overlaps it, and the selected card remains visible

#### Scenario: Details opens at 1800p or 4K
- **WHEN** the panel opens at a supported 2880 by 1800 or 3840 by 2160 viewport
- **THEN** the panel remains in the right column, the carousel uses its valid visible-card count, and no selected or unselected card overlaps the panel

#### Scenario: Details closes
- **WHEN** the panel closes
- **THEN** the workspace returns to its full-width carousel geometry without changing card order

### Requirement: Details reflow preserves selected-card visibility
Opening or closing Details SHALL recalculate the visible-card count and SHALL scroll the selected card into the available carousel area without reordering cards.

#### Scenario: Last selected card remains visible
- **WHEN** the selected card is near the end of the carousel and Details opens
- **THEN** the selected card remains visible beside the panel and retains its insertion index

