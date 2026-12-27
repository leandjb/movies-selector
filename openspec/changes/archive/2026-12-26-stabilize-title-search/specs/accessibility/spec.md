# Spec Delta

## ADDED Requirements

### Requirement: Search loading never drops focus to the page
Starting or finishing title search SHALL leave focus on a visible control inside the Add dialog. Temporary disabling MUST NOT make the page body the active element.

#### Scenario: Search is loading
- **WHEN** the Search action starts a request
- **THEN** focus remains on the Search control, input, or a visible loading-safe control inside the dialog

#### Scenario: Search fails before results
- **WHEN** a request fails before any result renders
- **THEN** focus returns to Search or Retry and the error is announced

### Requirement: Search focus exits are deterministic
Escape or Back from a result SHALL return to search editing, activating Back SHALL return to Add methods, and closing Add SHALL restore focus to the Add trigger.

#### Scenario: Escape from a result
- **WHEN** the visitor presses Escape or Back on a result
- **THEN** result rows close, the input regains focus, and the query remains editable

#### Scenario: Back from the last result
- **WHEN** the visitor moves Down from the final result and activates Back
- **THEN** the Add method list opens with predictable focus

### Requirement: Result count and focus boundaries are announced
The live region SHALL announce loading, count, empty, failure, selection recovery, and successful add outcomes without moving focus unexpectedly.

#### Scenario: Results finish loading
- **WHEN** between one and eight results render
- **THEN** the status announces the count and the first result becomes reachable with keyboard and D-pad
