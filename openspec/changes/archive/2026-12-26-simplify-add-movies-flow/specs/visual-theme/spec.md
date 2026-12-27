# Spec Delta

## ADDED Requirements

### Requirement: Add dialog presents a two-level hierarchy
The Add dialog SHALL use two visually distinct levels: a concise main level for Search and Advanced imports, and a subflow level that keeps the active route, body, and Back action readable. The interface MUST NOT show all import fields on the first level.

#### Scenario: Main level is concise
- **WHEN** Add movies opens
- **THEN** exactly two primary choices are visible
- **AND** repeated import labels and fields are hidden

#### Scenario: Subflow has one active route
- **WHEN** a Search or Advanced route opens
- **THEN** only that route's form and results are visible
- **AND** Back remains available without competing with Close

### Requirement: Add dialog copy uses short plain English
The main choices SHALL use `Search by title` and `Advanced imports`. Advanced routes SHALL use `Paste an IMDb or TMDB link`, `Import from GitHub username`, and `Import from a Gist URL or ID`.

#### Scenario: Main copy is short
- **WHEN** the first Add screen renders
- **THEN** its two choices use the approved copy

#### Scenario: Advanced copy identifies the input
- **WHEN** Advanced imports opens
- **THEN** each route identifies the accepted input source without technical or repeated helper text

### Requirement: Add dialog adapts without wrapping
PC and TV dialogs SHALL keep primary choices in a readable vertical stack, while Mobile landscape SHALL use a compact two-column or three-column action layout when height is constrained. No route labels SHALL wrap into an extra dialog row.

#### Scenario: PC and TV use a stable list
- **WHEN** Add movies opens on PC or TV ultrawide
- **THEN** its choices form a centered vertical list with large controls

#### Scenario: Mobile landscape uses compact columns
- **WHEN** Add movies opens in Mobile landscape
- **THEN** the main or Advanced choices use compact columns
- **AND** each action remains fully labeled or becomes icon-only with an accessible name
