# Spec Delta

## ADDED Requirements

### Requirement: Winner dialog has equivalent input navigation
The winner dialog SHALL support pointer, keyboard, touch, and remote-control navigation. Opening it SHALL focus Close, Enter SHALL activate the visible Close control, Escape or Back SHALL cancel the dialog, and cancellation SHALL return focus to the Show winner control that opened it.

#### Scenario: Keyboard opens and cancels the reveal
- **WHEN** a keyboard or D-pad visitor activates Show winner after full allocation
- **THEN** the results dialog opens with focus on Close
- **AND** Escape or Back closes it and returns focus to Show winner

#### Scenario: Close is activated
- **WHEN** Enter is activated while Close is focused
- **THEN** the results dialog closes and focus returns to Show winner

### Requirement: Winner results remain readable and focus-safe
The dialog's result body SHALL support directional page reading without obscuring focused elements beneath fixed dialog chrome. A focused control SHALL show a complete visible indicator on all four sides, and the dialog SHALL report its label and current scrollable result region to assistive technology.

#### Scenario: D-pad reads a long result list
- **WHEN** a remote-control visitor moves Up or Down through results that exceed the available dialog height
- **THEN** the visible scroll region moves to keep the current reading position visible
- **AND** focused controls remain fully visible

#### Scenario: Focus indicator is complete
- **WHEN** Close or another focusable result control is focused at any supported viewport
- **THEN** a complete indicator is visible on its top, right, bottom, and left sides

#### Scenario: Screen reader receives the dialog structure
- **WHEN** assistive technology enters the winner dialog
- **THEN** it announces the winner dialog label and the ranked results region without relying on decorative animation or color alone
