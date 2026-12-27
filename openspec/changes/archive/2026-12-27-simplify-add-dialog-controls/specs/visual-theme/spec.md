# Spec Delta

## ADDED Requirements

### Requirement: Add-dialog text has no opaque nested plate
Modal headings and Add-choice labels SHALL sit on the parent glass pane or use a transparent treatment. They MUST NOT create an opaque second pane behind text.

#### Scenario: Add dialog text is translucent
- **WHEN** the Add dialog renders in a browser with backdrop-filter support
- **THEN** title and choice-label text has no opaque `pane-fallback` plate and remains at least WCAG 2.2 AA contrast

#### Scenario: Fallback remains opaque at the pane level
- **WHEN** backdrop filters are unavailable
- **THEN** only the modal pane uses the approved opaque fallback and nested text plates remain absent

