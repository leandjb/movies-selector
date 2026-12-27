# Spec Delta

## ADDED Requirements

### Requirement: User-facing UI copy is English, plain, and text-first
Application-authored user-facing copy SHALL use short English labels, familiar verbs, and direct recovery instructions. Technical identifiers and implementation terminology MUST NOT appear when a simpler action-oriented message can explain the state.

#### Scenario: A visitor reads an action
- **WHEN** the interface presents an action, status, dialog, or error
- **THEN** the text uses plain English and names the next useful action when one exists

#### Scenario: A source fails
- **WHEN** search, country, provider, or detail data cannot be loaded
- **THEN** the message explains the failure and offers retry or an alternative without exposing endpoints, IDs, tokens, or internal resolution steps

### Requirement: Application-authored UI does not use emoji
Application-authored branding, controls, score indicators, fallback artwork, dialogs, toasts, and decorative copy MUST NOT use emoji or pictographic symbols. Meaning MUST remain understandable from text and geometry alone.

#### Scenario: Authored controls render
- **WHEN** automated tests inspect the board, dialogs, panel, fallback poster, and footer
- **THEN** no application-authored emoji is present

#### Scenario: Meaning remains available
- **WHEN** an action or state has no decorative glyph
- **THEN** its text label and accessible name fully communicate its purpose

### Requirement: Reference files define the approved board composition
`DESIGN.md` and `.impeccable/design.json` SHALL define one sticky status bar, an automatically changing vote-readiness slider, a compact command rail, a text-first full Details panel, a consistent top-right Close control, and a compact non-pane footer. The machine-readable and narrative sources MUST remain synchronized.

#### Scenario: Reference composition is complete
- **WHEN** repository guards compare the narrative and machine-readable design references
- **THEN** both sources describe the same approved shell, readiness, panel, control, and footer components

#### Scenario: A later component changes
- **WHEN** an apply task changes a referenced component recipe or token
- **THEN** the paired design references are updated together and the relevant automated detectors pass
