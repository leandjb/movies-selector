# Spec Delta

## ADDED Requirements

### Requirement: Seed loading remains keyboard and D-pad operable
The seeded cards SHALL enter the normal carousel focus model in loading, ready, and failed states. Loading or failed metadata MUST NOT move focus or create inaccessible duplicate controls.

#### Scenario: The first visit renders
- **WHEN** three loading seed cards render
- **THEN** the selected card is focusable with a visible focus indicator and can enter Details

#### Scenario: Seed hydration finishes
- **WHEN** a selected seed card changes from loading to ready
- **THEN** focus remains on that card and its Details, vote, remove, and clear interactions remain reachable

### Requirement: Seeded empty and failed states are announced honestly
The first-visit and hydration states SHALL be exposed in English without claiming that data or providers exist before a source returns them.

#### Scenario: Seed metadata is still loading
- **WHEN** the first card is loading
- **THEN** its status announces loading without invented title, poster, score, or availability

#### Scenario: A seed card fails
- **WHEN** both sources fail for a seed card
- **THEN** its error state is announced and remains keyboard reachable
