# Spec Delta

## ADDED Requirements

### Requirement: The board uses one sticky status bar
The board SHALL use one sticky top status bar for brand, board count, voter control, remaining-vote status, and the winner-ready action. A second glass status header or full-width glass footer MUST NOT compete with it.

#### Scenario: Board status renders
- **WHEN** the board page loads at a supported landscape viewport
- **THEN** one top sticky pane contains the board count, voter control, and readiness state

#### Scenario: The footer renders
- **WHEN** the board reaches its lower boundary
- **THEN** the disclaimer and credit appear as compact text without a large glass pane

### Requirement: TV controls use a larger text-first scale
Primary text actions SHALL use approximately 1rem to 1.1rem Sora labels and at least 3.5rem height. Secondary actions SHALL remain at least 3.25rem high, while compact `+`, `-`, and Close controls SHALL provide at least a 3.2rem square target.

#### Scenario: A text button is rendered
- **WHEN** the TV shell renders a primary or secondary action
- **THEN** the action uses the approved minimum text and hit-target scale without truncating its label

#### Scenario: A compact control is rendered
- **WHEN** a vote or Close control renders
- **THEN** its symbol or text and focus outline remain legible inside the approved square target

### Requirement: Close controls are visually consistent
Modal and panel surfaces SHALL place a text-first Close control in the same top-right region with shared size, border, radius, and focus geometry. Back controls that navigate within a multi-screen dialog SHALL remain separate from closing the surface.

#### Scenario: A surface can be closed
- **WHEN** Add, vote budget, winner, or Details is open
- **THEN** the surface exposes a consistently placed Close action

#### Scenario: Search moves to the prior screen
- **WHEN** the visitor activates Back inside title search
- **THEN** only the search screen changes and the Add dialog remains governed by its separate Close action
