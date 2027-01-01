# spatial-navigation Specification

## Purpose
Defines deterministic PC keyboard and TV D-pad navigation for cards, command rails, dialogs, and panels without relying on pointer hover or a remote cursor.

## Requirements

### Requirement: Carousel selection is spatial and stable
The board SHALL expose one selected movie at a time inside a horizontal carousel. Left and Right SHALL select adjacent movies without changing insertion order, and the carousel SHALL use snap positions without autoplay.

#### Scenario: Select the next movie
- **WHEN** a visitor presses Right while a card owns carousel focus
- **THEN** the next card is selected, receives visible focus, and no movie is reordered

#### Scenario: Reach the carousel boundary
- **WHEN** Right is activated on the last card or Left on the first card
- **THEN** focus remains on the boundary card and no selection wraps implicitly

#### Scenario: Carousel stays still
- **WHEN** the board is idle
- **THEN** the carousel MUST NOT advance or move automatically

### Requirement: D-pad moves between semantic focus zones
The interface SHALL map focus into top status, carousel, and bottom command zones. Up and Down SHALL move between zones, while Left and Right SHALL move within the active horizontal zone.

#### Scenario: Move from carousel to actions
- **WHEN** a visitor presses Down from a selected card
- **THEN** focus enters the selected-card action rail at the first meaningful action

#### Scenario: Move from actions to status
- **WHEN** a visitor presses Up from the selected-card action rail
- **THEN** focus returns to the selected card or the nearest top-bar control according to the active spatial position

### Requirement: Enter and Escape have consistent meanings
Enter or Space SHALL activate the focused control. Escape or a TV Back action SHALL close the current panel or dialog, or return one modal screen, without mutating board state unless an action was explicitly activated.

#### Scenario: Enter opens Details
- **WHEN** Enter is activated on a selected card
- **THEN** the Details panel opens for that card

#### Scenario: Back closes Details
- **WHEN** Back is activated inside Details
- **THEN** the panel closes and focus returns to the selected card or its Details control

#### Scenario: Back cancels a dialog screen
- **WHEN** Back is activated on a multi-screen Add dialog
- **THEN** the dialog returns to its previous screen without creating, removing, or modifying a movie

### Requirement: Focus returns to a valid target
Closing a dialog, side panel, or destructive action SHALL return focus to a target that still exists. If the original target was removed, focus SHALL move to the next relevant card, previous card, or Add movies control.

#### Scenario: Remove the selected card
- **WHEN** the selected card is removed
- **THEN** focus moves to the next card if available, otherwise the previous card, otherwise Add movies

### Requirement: Focus has a non-color indicator
Focused controls and selected cards SHALL have a visible outline, geometry change, or text marker that remains distinguishable without relying on color alone. Focus SHALL meet WCAG 2.2 AA non-text contrast.

#### Scenario: Card focus is visible
- **WHEN** a card receives keyboard or D-pad focus
- **THEN** a 3px-equivalent outline and selected marker identify it independently of hue

#### Scenario: Destructive action is focused
- **WHEN** Remove or Clear all receives focus
- **THEN** it uses the same gold focus indicator as other controls while retaining its red destructive meaning

### Requirement: Text editing owns directional keys
While a text input or native on-screen keyboard is editing, Up, Down, Left, and Right SHALL belong to text entry and SHALL NOT navigate the spatial interface. Escape or Back SHALL leave editing and return to the previous focus step.

#### Scenario: Search input is editing
- **WHEN** a visitor edits a title-search field
- **THEN** arrow keys manipulate or remain within the input/keyboard rather than moving carousel selection

#### Scenario: Search editing is canceled
- **WHEN** Escape is activated while the search field is editing
- **THEN** the previous dialog screen receives focus and no search is submitted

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

### Requirement: Portrait feed is keyboard and D-pad operable
In portrait, Up and Down on a card SHALL snap the previous or next card to the center and select it. Enter SHALL flip the selected card. On the card back, the Details navigation rules SHALL apply, and Back or Escape at the tab level SHALL flip the card to its front with focus on the card. Down from the last card SHALL move focus to the bottom bar, and Up from the first card SHALL move focus to the top bar.

#### Scenario: Keyboard flips a card
- **WHEN** a card has focus in portrait and the visitor presses Enter
- **THEN** the card flips and focus moves to its active Details tab

#### Scenario: Back returns to the front
- **WHEN** a card back's tab has focus and the visitor presses Back
- **THEN** the card flips to its front and the card receives focus
