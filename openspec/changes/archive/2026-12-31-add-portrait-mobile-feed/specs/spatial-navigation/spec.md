# Spec Delta

## ADDED Requirements

### Requirement: Portrait feed is keyboard and D-pad operable
In portrait, Up and Down on a card SHALL snap the previous or next card to the center and select it. Enter SHALL flip the selected card. On the card back, the Details navigation rules SHALL apply, and Back or Escape at the tab level SHALL flip the card to its front with focus on the card. Down from the last card SHALL move focus to the bottom bar, and Up from the first card SHALL move focus to the top bar.

#### Scenario: Keyboard flips a card
- **WHEN** a card has focus in portrait and the visitor presses Enter
- **THEN** the card flips and focus moves to its active Details tab

#### Scenario: Back returns to the front
- **WHEN** a card back's tab has focus and the visitor presses Back
- **THEN** the card flips to its front and the card receives focus
