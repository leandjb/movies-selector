# Spec Delta

## ADDED Requirements

### Requirement: Details body boundaries never trap focus
The active Details body and its controls SHALL provide deterministic Down and Up exits while preserving the selected tab and open panel. At a lower boundary, Down SHALL move to the fixed source action when available; at an upper boundary, Up SHALL return to the active tab through the body focus level.

#### Scenario: Last body control exits downward
- **WHEN** the final visible Watch or About body control is focused and the visitor presses Down
- **THEN** the fixed source action receives focus
- **AND** the panel remains open with the same active tab

#### Scenario: Static body exits after scrolling
- **WHEN** a scrollable About or Watch body has no later focusable control and the visitor presses Down at its lower scroll boundary
- **THEN** the fixed source action receives focus when visible
- **AND** the board behind Details does not scroll

#### Scenario: Source action returns upward
- **WHEN** the fixed source action is focused and the visitor presses Up
- **THEN** focus returns to the last visible body control, or to the body when no body control exists

#### Scenario: Body exits preserve Details
- **WHEN** the visitor leaves a body or the source action with Up, Left, Right, Escape, or Back
- **THEN** focus returns to the active tab according to the current level
- **AND** the Details panel remains open until Back or Escape is activated from the tab level
