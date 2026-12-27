# Spec Delta

## ADDED Requirements

### Requirement: Panel scroll is keyboard and D-pad operable
The active panel body SHALL be a named focusable scroll region. Left and Right SHALL control tabs, Down SHALL enter the active body, Up and Down SHALL scroll static content or move through controls, and Escape or Back SHALL leave the current subview before closing the panel.

#### Scenario: About content scrolls
- **WHEN** the About tab has content taller than the fixed panel body and the visitor activates Down
- **THEN** the content scrolls within the panel without scrolling the board behind it

#### Scenario: Tab navigation remains available
- **WHEN** the visitor uses Left or Right from a Details tab
- **THEN** the active tab changes, its panel body resets to the top, and focus remains visible

### Requirement: Panel focus follows the latest selected card
Opening the panel SHALL move focus into it. Selecting another card while open SHALL keep focus on the new card. Closing SHALL return focus to that latest selected card or its surviving Details action.

#### Scenario: Card changes while panel is open
- **WHEN** card B is selected after the panel was opened from card A
- **THEN** focus remains on B and closing returns focus to B

#### Scenario: The selected card is removed
- **WHEN** the selected card is removed while its panel is open
- **THEN** focus and panel context move to a neighboring card or the panel closes when the board is empty

### Requirement: Country selection restores focus
Applying or canceling a country choice SHALL return focus to the country control. A hidden empty selector MUST NOT retain the active focus element.

#### Scenario: Country selection is canceled
- **WHEN** the visitor presses Escape or Back in the open selector
- **THEN** the prior country remains selected and focus returns to the country control

#### Scenario: Region loading fails
- **WHEN** region loading fails before a selector opens
- **THEN** focus remains on the country control or Retry and no hidden list item receives focus

### Requirement: Close placement is consistent
The Details panel, Add dialog, budget dialog, and winner dialog SHALL expose the same top-right Close action. Close SHALL cancel the surface, return focus, and use a plain English accessible name.

#### Scenario: Details closes
- **WHEN** the visitor activates Close in Details
- **THEN** the panel closes and focus returns to the latest selected card
