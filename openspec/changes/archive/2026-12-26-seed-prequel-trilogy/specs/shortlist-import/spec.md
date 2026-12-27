# Spec Delta

## ADDED Requirements

### Requirement: A genuine first visit starts with the prequel trilogy
When both the board key and the seed marker are absent, the site SHALL create three loading cards in this order: Episode I `tt0120915`, Episode II `tt0121765`, and Episode III `tt0121766`. The cards SHALL render before metadata finishes.

#### Scenario: Fresh visitor sees three cards
- **WHEN** the board key and seed marker do not exist
- **THEN** exactly three cards render in episode order and each begins hydration

#### Scenario: A valid existing board is restored
- **WHEN** the board key exists with compatible movies
- **THEN** the site restores that board and does not insert seed cards

### Requirement: The seed runs only once
The site SHALL persist a bounded seed marker before seed hydration starts. A present board key, marker, malformed stored board, removed seed card, or explicitly cleared board SHALL prevent reseeding.

#### Scenario: Clear all survives reload
- **WHEN** the visitor clears all three seed cards and reloads
- **THEN** the board remains empty because the seed marker survives

#### Scenario: The last card is removed
- **WHEN** the visitor removes the final card from a seeded board and reloads
- **THEN** the board remains empty and no seed request starts

#### Scenario: Stored board is malformed
- **WHEN** a board key exists but normalizes to no usable cards
- **THEN** the site does not treat the storage as a first visit and does not reseed

### Requirement: Seed failures remain honest and independent
Each seed card SHALL hydrate independently through TMDB and IMDb fallback. A failed source MUST affect only its card, and no title, year, score, poster, or provider SHALL be fabricated.

#### Scenario: One seed card falls back to IMDb
- **WHEN** TMDB fails for Episode II but IMDb responds
- **THEN** Episode II becomes ready from IMDb while the other cards continue independently

#### Scenario: One seed card fails completely
- **WHEN** neither source provides usable data for one seed card
- **THEN** that card enters the honest error state and the other cards remain usable

### Requirement: Explicitly cleared board state
When the board has no movies after a visitor has removed or cleared them, the page SHALL show an inviting empty state that directs the visitor to paste a link or import a gist. The show-winner control SHALL be disabled while the board is empty.

#### Scenario: Cleared board shows the empty state
- **WHEN** the board contains no movies after an explicit Clear all or last-card removal
- **THEN** the page shows the empty state and the show-winner control is disabled

## REMOVED Requirements

### Requirement: Empty board state
**Reason**: The old requirement defines an empty first visit, which is replaced by the seeded first visit while preserving an empty state after explicit removal.
**Migration**: Use `Explicitly cleared board state` for empty boards and the prequel-seed requirement for genuine first visits.
