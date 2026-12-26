# Spec Delta

## ADDED Requirements

### Requirement: Add dialog supports title search
The Add movies dialog SHALL offer Search a movie or series as its first path, followed by Gist import and direct-link entry. Selecting Search MUST open a focused query screen and SHALL NOT change existing board or vote state until a result is resolved and added.

#### Scenario: Search is the first Add option
- **WHEN** the visitor opens Add movies
- **THEN** title search is the first full-row D-pad and keyboard target

#### Scenario: Search is canceled
- **WHEN** the visitor closes Search or returns from results without selecting a title
- **THEN** the board, stored cards, and vote state remain unchanged

### Requirement: Search additions use existing board rules
A title selected through search SHALL use the same duplicate detection, insertion order, nine-card cap, metadata hydration, loading state, and import summary behavior as direct IMDb/TMDB links.

#### Scenario: Search adds a free-slot title
- **WHEN** the visitor selects a valid unique result on a board below nine cards
- **THEN** one card is added in insertion order and normal hydration begins

#### Scenario: Search cannot exceed the board cap
- **WHEN** the board already has nine movies and a search result is selected
- **THEN** no card is added and the existing board-full outcome is shown

#### Scenario: Search duplicate is reported
- **WHEN** the selected result resolves to an existing IMDb identity
- **THEN** a duplicate outcome is shown and the existing card remains unchanged
