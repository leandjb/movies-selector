# Spec Delta

## ADDED Requirements

### Requirement: Portrait Details opens on the card back
In portrait, activating the centered card SHALL flip it to show Details on its back, at the card's own size. Activating a peeking card SHALL only center and select it. The card SHALL flip back through Close, Back, Escape, or scrolling another card to the center, and focus SHALL return to the card. The card back SHALL use the same Details content, states, and navigation as the side panel.

#### Scenario: Tap on the centered card
- **WHEN** the visitor taps the centered card
- **THEN** the card flips and its back shows the Details header, Watch, and About
- **AND** focus moves to the active tab

#### Scenario: Tap on a peeking card
- **WHEN** the visitor taps a card that is not centered
- **THEN** that card snaps to the center and becomes selected without flipping

#### Scenario: Scrolling away flips back
- **WHEN** a card shows its back and the visitor scrolls another card to the center
- **THEN** the first card flips back to its front and the new card is selected

### Requirement: Card back offers Remove from board
The portrait card back SHALL end with a red `Remove from board` action, visually separated from the attribution and source action. Activating it SHALL remove the movie immediately without a confirmation dialog and SHALL move selection and focus to the next card, the previous card, or Add movies.

#### Scenario: Remove from the card back
- **WHEN** the visitor activates Remove from board on the third of five cards
- **THEN** the movie and its votes are removed without a dialog and the next card is centered, selected, and focused
