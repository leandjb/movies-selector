# Spec Delta

## MODIFIED Requirements

### Requirement: Add dialog hierarchy is keyboard and D-pad operable
Every first-level choice, advanced route, form, result, and Back action SHALL be reachable with keyboard and D-pad equivalents. Up and Down SHALL move within the active visible choice list, Enter SHALL activate, Escape SHALL close the dialog, and Back SHALL return one level.

#### Scenario: Main choices use spatial navigation
- **WHEN** a keyboard or D-pad user opens Add movies
- **THEN** Up and Down or Tab move between Search by title and Advanced imports
- **AND** Enter opens the focused branch with visible focus

#### Scenario: Advanced choices use spatial navigation
- **WHEN** the Advanced route list is visible
- **THEN** Up and Down move among direct link, GitHub username, and Gist reference choices in visual order
- **AND** Enter opens only the focused route

#### Scenario: Advanced Back returns one level
- **WHEN** the visitor activates Back inside an advanced route
- **THEN** focus returns to Advanced imports on the prior level
- **AND** the dialog remains open

#### Scenario: Close restores the trigger
- **WHEN** the visitor closes Add movies from any level
- **THEN** the dialog closes
- **AND** focus returns to `#add-movies`

## ADDED Requirements

### Requirement: Details scroll boundaries expose a focus exit
From a focused Details tab body, directional keys SHALL scroll or traverse controls while the body has work to do, then SHALL move to an adjacent focusable surface instead of consuming keys at a boundary. Focus SHALL stay visible, and the panel SHALL remain open until Back or Escape is activated at the tab level.

#### Scenario: Down leaves a lower boundary
- **WHEN** focus is on the last body control or the body is scrolled to its lower edge
- **THEN** Down moves focus to the visible source action

#### Scenario: Up leaves an upper boundary
- **WHEN** focus is on the body at its top edge or on the first body control
- **THEN** repeated Up movement ascends to the active tab

#### Scenario: Enter on a tab keeps an exit path
- **WHEN** the visitor enters Watch or About with Enter and moves into its scrollable body
- **THEN** the active body retains arrow, Back, and Escape paths to the tab
- **AND** no document-level handler closes Details during the same internal event
