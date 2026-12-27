# Spec Delta

## ADDED Requirements

### Requirement: About uses compact semantic chips
About SHALL render Duration once and each genre as compact squircle-inspired chips beneath the DETAILS heading, followed by the STORY block. Chips SHALL wrap without truncation and SHALL use control-fill rather than nested glass panes.

#### Scenario: Long genre list wraps
- **WHEN** the title has more genres than fit on one row
- **THEN** genre chips wrap symmetrically and their full text remains visible

### Requirement: Watch provider links use wrapping chips
Streaming and Rent providers SHALL render as text-first chip-links with a shared radius, minimum hit target, long-name wrapping, and the complete focus recipe.

#### Scenario: Provider name is long
- **WHEN** a provider name exceeds one compact row
- **THEN** the chip expands or wraps without clipping its label or focus indicator

### Requirement: Details regions remain responsive and stable
The Details panel SHALL keep a fixed header, two-tab row, one scrollable active body, fixed source action, and top-right `x` Close across desktop, TV, ultrawide, and Mobile landscape.

#### Scenario: Tab or provider content changes
- **WHEN** About and Watch switch or a provider request replaces its state
- **THEN** the outer panel height and fixed regions remain stable
