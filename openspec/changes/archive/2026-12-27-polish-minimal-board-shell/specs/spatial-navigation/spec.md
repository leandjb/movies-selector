# Spec Delta

## ADDED Requirements

### Requirement: The board establishes spatial focus on first load
The board SHALL assign focus to one valid spatial target after first render without requiring pointer input, a click, or a Tab activation. A populated board SHALL prefer the selected or first card, and an empty board SHALL prefer Add movies.

#### Scenario: First D-pad key moves from a populated board
- **WHEN** the first visitor presses Right after the board's initial render
- **THEN** the next card, if one exists, receives focus and selection

#### Scenario: First D-pad key moves from an empty board
- **WHEN** an empty board finishes its initial render and the visitor activates Enter
- **THEN** the Add movies dialog opens without a prior click or Tab step

### Requirement: Initial focus is not stolen by background work
Metadata completion, request updates, and noninteractive status announcements SHALL NOT replace the initial valid focus target.

#### Scenario: A card finishes hydrating
- **WHEN** background metadata finishes after initial focus is established
- **THEN** the currently focused spatial control remains focused

