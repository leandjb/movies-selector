# Spec Delta

## ADDED Requirements

### Requirement: Card metadata keeps a fixed position
Every movie card SHALL render its score badge followed by its year badge, as `[TMDB 8.0][1995]`, in a row anchored to the card's bottom-right corner. Titles of any length SHALL NOT move that row. A missing score SHALL read `No score` and a missing year SHALL read `No year`. Both badges SHALL use the informational recipe.

#### Scenario: Long and short titles share badge positions
- **WHEN** a card with a one-line title and a card with a four-line title render in the same row
- **THEN** their badge rows have the same vertical position and both cards have the same height

#### Scenario: Score is unavailable
- **WHEN** a card renders a title whose score is unknown
- **THEN** the score badge reads `No score` in the same position

### Requirement: Card titles reserve two lines
The card title SHALL reserve exactly two lines of height and SHALL end longer titles with an ellipsis. The complete title SHALL remain available in the card's accessible name and in Details.

#### Scenario: Title exceeds two lines
- **WHEN** a title would need three or more lines at the rendered card width
- **THEN** it shows two lines ending in an ellipsis and the card height is unchanged

### Requirement: Card slot badge marks position and selection
Every card SHALL show its one-based carousel position in its top-left corner. An unselected card SHALL show the number in the informational recipe. The selected card SHALL show one gold badge reading `<n> SELECTED`, and no other gold selection marker SHALL be painted on the card.

#### Scenario: Selection moves
- **WHEN** the selection moves from slot 2 to slot 3
- **THEN** slot 2 shows a light `2` badge and slot 3 shows a gold `3 SELECTED` badge

#### Scenario: A card is removed
- **WHEN** the card in slot 2 of 4 is removed
- **THEN** the remaining cards show slots 1 to 3 in insertion order
