# Spec Delta

## ADDED Requirements

### Requirement: LG WebOS remote keys traverse title search
The Add title-search flow SHALL recognize standardized arrow, Enter, Escape, and Back names plus LG WebOS legacy numeric representations for Up 38, Down 40, Left 37, Right 39, Enter 13, and Back 461. Each recognized key SHALL perform the same transition as its standardized representation.

#### Scenario: WebOS Enter advances
- **WHEN** the LG WebOS remote emits numeric Enter from the focused Search action
- **THEN** the title search starts once and focus remains on a visible dialog control

#### Scenario: WebOS directional keys traverse results
- **WHEN** search results are visible and the LG WebOS remote emits numeric Down or Up
- **THEN** focus moves to the adjacent result without returning to the board behind the dialog

#### Scenario: WebOS Back returns one level
- **WHEN** the LG WebOS remote emits numeric Back while a search result owns focus
- **THEN** the dialog cancels or leaves the result level according to the current screen and does not add the result

### Requirement: Text editing owns remote directional keys
While the title field is editing, Up and Down SHALL remain owned by text entry and SHALL NOT be used for spatial result navigation unless the browser leaves or ends editing.

#### Scenario: Query remains editable
- **WHEN** the title input owns focus and the remote emits directional keys
- **THEN** the dialog does not move focus to a result and the query field remains active

