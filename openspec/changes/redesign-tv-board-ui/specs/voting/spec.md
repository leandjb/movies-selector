# Spec Delta

## MODIFIED Requirements

### Requirement: Vote counter is visible
The selected-card command rail SHALL display a visible vote counter with controls to decrease and increase the votes allocated to the selected movie. The counter MUST update immediately, and the rail SHALL bind its accessible names and actions to the selected movie.

#### Scenario: Counter shows the net score
- **WHEN** a movie is selected in the carousel
- **THEN** the rail displays that movie's current allocated votes

#### Scenario: Counter updates live
- **WHEN** the visitor increases or decreases the selected movie's votes
- **THEN** the rail updates immediately to the new value and the card selection remains unchanged

#### Scenario: No-vote state remains visible
- **WHEN** the selected movie has zero votes
- **THEN** the rail displays zero and the decrease control is disabled

### Requirement: Grid order is stable
The horizontal carousel SHALL keep cards in the order added to the board. Allocating votes, opening Details, or changing the visible card count MUST NOT move, reorder, or re-sort any card.

#### Scenario: Voting does not move cards
- **WHEN** the visitor allocates or returns votes for any movie
- **THEN** every card keeps its insertion position in the carousel

#### Scenario: New movies append to the grid
- **WHEN** a new movie is added to the board
- **THEN** its card appears after the existing cards and the current selection is preserved unless the board was empty

#### Scenario: Details reflow preserves order
- **WHEN** the Details panel opens and the number of visible cards changes
- **THEN** the same cards remain in insertion order and the selected card remains visible

## ADDED Requirements

### Requirement: Vote controls apply to the selected movie
The bottom rail's vote controls SHALL act only on the currently selected movie, and their accessible names SHALL include that movie's title or bounded fallback label.

#### Scenario: Select another movie
- **WHEN** carousel selection changes from one movie to another
- **THEN** the vote controls and count switch to the new selection before the controls accept activation

#### Scenario: Stale control activation is ignored
- **WHEN** a queued or programmatic vote activation refers to a card that is no longer selected
- **THEN** the action MUST NOT allocate or remove votes from the wrong movie
