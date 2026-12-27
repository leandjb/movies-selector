# Spec Delta

## ADDED Requirements

### Requirement: Add dialog presents search and advanced imports
The Add movies dialog SHALL present `Search by title` and `Advanced imports` as its only first-level choices. Existing accepted inputs and import limits SHALL remain unchanged.

#### Scenario: Add dialog opens at its main level
- **WHEN** the visitor activates `Add movies`
- **THEN** the dialog shows Search by title and Advanced imports
- **AND** link, username, and Gist fields are not shown until Advanced imports is activated

#### Scenario: Search remains a direct path
- **WHEN** the visitor chooses Search by title
- **THEN** the existing title-search form opens
- **AND** selecting a result uses the existing board add pipeline

### Requirement: Advanced imports expose three bounded routes
Advanced imports SHALL show separate entry points for an IMDb/TMDB link, a GitHub username, and a Gist URL or ID. Each route SHALL use the existing validation, request limits, duplicate detection, board capacity, and import summary behavior.

#### Scenario: Direct link route
- **WHEN** the visitor chooses the IMDb/TMDB link route
- **THEN** a single-link form appears
- **AND** submitting a valid unique title adds it through the current add pipeline

#### Scenario: GitHub username route
- **WHEN** the visitor submits a GitHub username
- **THEN** an importable Gist picklist appears
- **AND** choosing a Gist imports it through the existing bounded pipeline

#### Scenario: Gist reference route
- **WHEN** the visitor submits a Gist URL or ID
- **THEN** that Gist is loaded and reviewed before its titles are imported
- **AND** invalid, duplicate, and over-capacity references use existing summaries

### Requirement: Dialog Back preserves the flow hierarchy
Back SHALL move from a subflow to Advanced imports and from Advanced imports to the Add dialog's main level. Closing at any level SHALL leave the board unchanged unless an action has already completed.

#### Scenario: Back exits one level
- **WHEN** the visitor activates Back in a link, username, Gist, or search subflow
- **THEN** the prior dialog level appears
- **AND** the board remains unchanged

#### Scenario: Close cancels an unfinished subflow
- **WHEN** the visitor closes Add movies before an import completes
- **THEN** the open work is canceled or invalidated
- **AND** focus returns to the Add movies trigger
