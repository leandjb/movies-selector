# Spec Delta

## ADDED Requirements

### Requirement: Close controls are reachable by D-pad on every surface
Details, Add movies, Erase everything, and Show winner SHALL let a D-pad visitor reach their Close control. Up from the surface's first navigation level SHALL move focus to Close, and in Details Right from the About tab SHALL also reach it. Down or Left from Close SHALL return to the first level. Enter or Back on Close SHALL close the surface and return focus to its origin.

#### Scenario: Details Close is reached from a tab
- **WHEN** focus is on the Watch or About tab and the visitor presses Up
- **THEN** focus moves to the Details Close control with a complete focus indicator

#### Scenario: Details Close is reached laterally
- **WHEN** focus is on the About tab and the visitor presses Right
- **THEN** focus moves to the Details Close control

#### Scenario: Add movies Close is reached
- **WHEN** focus is on the first control of the current Add screen and the visitor presses Up
- **THEN** focus moves to the dialog Close control, and Down returns to that first control

#### Scenario: Erase everything Close is reached
- **WHEN** focus is on Cancel or Erase and the visitor presses Up
- **THEN** focus moves to the dialog Close control

#### Scenario: Close is activated
- **WHEN** a D-pad visitor presses Enter on any Close control
- **THEN** the surface closes and focus returns to the control or card that opened it

### Requirement: Focused elements are never obscured
A focused element SHALL NOT be covered, fully or partly, by the top status bar, the bottom rail, a panel, or a dialog. When focus moves to an element that is partly hidden, the owning scroll container SHALL bring it fully into view first.

#### Scenario: Focus sweep finds no obscured element
- **WHEN** browser automation moves focus through the board, Details Watch and About, Add movies, Erase everything, and Show winner with D-pad keys at every geometry matrix viewport
- **THEN** at every step `elementFromPoint` at the focused element's center and four inset corners returns that element or a descendant

### Requirement: Lost focus recovers on the next key
When focus rests on the document body, the next arrow key or Enter SHALL only place focus, without activating anything. Focus SHALL move to the active tab when Details is open, the first control of the current screen when Add movies is open, Close when Show winner is open, Cancel when Erase everything is open, and otherwise the selected card, or Add movies on an empty board.

#### Scenario: Focused element is removed inside Details
- **WHEN** the focused Details control is removed from the document and the visitor presses Down
- **THEN** focus moves to the active Details tab and no action runs

#### Scenario: Focus is lost inside Erase everything
- **WHEN** focus falls to the body while Erase everything is open and the visitor presses Enter
- **THEN** focus moves to Cancel and the board is not erased

#### Scenario: Focus is lost on the board
- **WHEN** focus falls to the body with no surface open and the visitor presses Right
- **THEN** focus moves to the selected card, or to Add movies when the board is empty, and votes and selection are unchanged

## MODIFIED Requirements

### Requirement: Two-tab Details navigation is spatially explicit
Left and Right SHALL move between Watch and About without wraparound, and Right from About SHALL move to the Details Close control. Down SHALL enter the active body, Up from a tab SHALL move to Close, lateral navigation from a body SHALL return to the active tab as declared, and Enter SHALL activate actionable controls.

#### Scenario: Tabs are traversed
- **WHEN** a keyboard or D-pad visitor uses Left or Right on a Details tab
- **THEN** focus moves from Watch to About, from About to Close, or from About back to Watch, and Left on Watch keeps focus on Watch

#### Scenario: Source action is independent
- **WHEN** a visitor reaches and activates the fixed source action
- **THEN** the external URL opens and the active tab remains unchanged
