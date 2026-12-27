# Spec Delta

## ADDED Requirements

### Requirement: Add subroutes have no visible Back controls
Add main, Search, Advanced, link, username, and Gist screens SHALL NOT render visible Back buttons. Pointer and touch users SHALL use the top-right Close action to leave the dialog, then reopen it to choose another route.

#### Scenario: A subroute opens
- **WHEN** any Add route opens
- **THEN** no visible `Back` button is present in that route

### Requirement: D-pad Back preserves the Add hierarchy
The Add dialog SHALL still handle the `Back` key or remote event. Back SHALL return to the prior screen when a hierarchy exists, cancel the obsolete screen work, and restore focus to the control that opened it.

#### Scenario: Back leaves a direct-link route
- **WHEN** a keyboard or D-pad visitor presses Back from a direct-link route
- **THEN** the Advanced route becomes active and focus returns to the link route choice

#### Scenario: Back leaves the main level
- **WHEN** Back is activated from the main Add level
- **THEN** the dialog closes and focus returns to Add movies

### Requirement: Critical Add routes have end-to-end browser coverage
Title search, direct link, GitHub username, and Gist URL or ID SHALL each be proven in the Dockerized Playwright environment for activation, completion, failure, cancellation, and focus return.

#### Scenario: Every route is exercised
- **WHEN** the browser suite runs
- **THEN** each Add route completes at least one successful or recoverable flow without pointer input
