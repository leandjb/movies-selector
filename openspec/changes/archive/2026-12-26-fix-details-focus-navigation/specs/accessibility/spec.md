# Spec Delta

## ADDED Requirements

### Requirement: Details focus has explicit navigation levels
Details SHALL use three focus levels: tabs, the active tab body, and controls inside that body. Every level SHALL expose at least one D-pad path to the prior level without requiring pointer input.

#### Scenario: Down enters the active body
- **WHEN** focus is on a Details tab and the visitor presses Down
- **THEN** focus enters the active tab body
- **AND** the body has a visible focus indicator

#### Scenario: Up at the top exits static scroll
- **WHEN** the focused body is at scroll position zero and the visitor presses Up
- **THEN** focus returns to the active tab
- **AND** the Details panel remains open

#### Scenario: Left or Right exits the body
- **WHEN** focus is in the active body and the visitor presses Left or Right
- **THEN** focus returns to the active tab without closing Details
- **AND** a subsequent Left or Right command changes tabs normally

### Requirement: Back and Escape ascend one Details level
Back or Escape from a body control or the body SHALL return focus to the active tab. Back or Escape from the active tab SHALL close Details and restore focus to the latest selected card. An open country popover SHALL retain highest cancellation priority.

#### Scenario: First Back leaves the body
- **WHEN** focus is inside a scrollable body and the visitor presses Back
- **THEN** the body remains open
- **AND** focus moves to the active tab

#### Scenario: Second Back closes Details
- **WHEN** focus is on the active tab and the visitor presses Back again
- **THEN** Details closes
- **AND** focus returns to the latest selected movie card

#### Scenario: Country popover receives the first Back
- **WHEN** the country popover is open and the visitor presses Back
- **THEN** only the popover closes
- **AND** focus returns to the country control

### Requirement: Actionable body controls have spatial navigation
Up and Down in Watch or Links SHALL move through actionable controls while keeping the focused control visible. Enter SHALL activate the focused link or control, and Left, Right, or Back SHALL return to the active tab.

#### Scenario: Watch controls are traversed
- **WHEN** focus enters the Watch body and the visitor presses Down repeatedly
- **THEN** focus follows country, Retry when present, Streaming providers, and Rent providers in order
- **AND** each active control scrolls into view

#### Scenario: Links controls are traversed
- **WHEN** focus enters the Links body and the visitor presses Down repeatedly
- **THEN** focus follows Trailer, TMDB, and IMDb links in their rendered order
- **AND** Enter activates the focused link

### Requirement: Internal navigation consumes its own close event
When Details resolves a Back or Escape event internally, the event SHALL be consumed so no document-level listener closes the panel during the same action.

#### Scenario: Internal Back does not close the panel
- **WHEN** a body handles Back by returning to its active tab
- **THEN** the panel remains open
- **AND** no global close handler runs for that event
