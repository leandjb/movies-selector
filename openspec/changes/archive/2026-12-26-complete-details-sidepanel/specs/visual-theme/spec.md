# Spec Delta

## ADDED Requirements

### Requirement: Details panel has bounded internal geometry
The Details panel SHALL keep a fixed overall height aligned with the carousel and SHALL scroll only the active tab body. Tabs and the Close action SHALL stay visible, and panel content MUST NOT overflow its box.

#### Scenario: Long content renders
- **WHEN** a movie has overview and ten cast entries that exceed the available panel height
- **THEN** the body scrolls internally while tabs and Close remain fixed

#### Scenario: Provider names wrap
- **WHEN** a provider name is long
- **THEN** the provider action wraps safely inside the panel without escaping its border

### Requirement: Panel width remains TV-readable
The panel SHALL occupy approximately 34% of the supported board workspace as the default, keeping at least two cards visible beside it. It MAY expand when automated geometry checks show 34% would clip required controls.

#### Scenario: 16:9 board opens Details
- **WHEN** Details opens at the supported 16:9 viewport
- **THEN** two movie cards and the panel remain visible without horizontal document overflow

#### Scenario: Ultrawide board opens Details
- **WHEN** Details opens at an ultrawide viewport
- **THEN** the panel preserves readable line lengths while the carousel keeps the configured maximum visible-card behavior
