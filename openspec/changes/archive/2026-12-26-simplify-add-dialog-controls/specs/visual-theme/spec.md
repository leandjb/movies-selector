# Spec Delta

## ADDED Requirements

### Requirement: Dialog Close controls use one recipe
Modal and dialog Close controls SHALL use one squircle-inspired recipe for dimensions, padding, border, radius, top-right inset, and focus separation.

#### Scenario: Surfaces share Close geometry
- **WHEN** Add, winner, and clear-all dialogs are compared in browser geometry tests
- **THEN** their Close controls differ only by accessible name or content-specific state, not by visual recipe

### Requirement: Dialog content reserves the Close area
Modal headers SHALL reserve an exclusive top-right Close area and SHALL keep titles, Search actions, route content, and status text outside that area at every supported viewport.

#### Scenario: Search and Close remain separated
- **WHEN** the title-search screen renders in a short Mobile landscape viewport
- **THEN** Search and the Close control remain fully visible, aligned, and non-overlapping
