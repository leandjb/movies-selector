# Spec Delta

## ADDED Requirements

### Requirement: Details panel has a complete focus lifecycle
Opening the side panel SHALL move focus to its first meaningful tab or control, closing it SHALL return focus to the selected card or originating Details control, and selecting a different card while the panel is closed SHALL not leave stale focus.

#### Scenario: Panel opens from D-pad
- **WHEN** Enter is activated on the selected card
- **THEN** the panel opens and focus enters the selected Watch/About/Links tab

#### Scenario: Panel closes with Back
- **WHEN** Back or Escape is activated in the panel
- **THEN** the panel closes and focus returns to a still-visible board target

### Requirement: Country selector is keyboard and D-pad operable
The country selector SHALL use a visible listbox or native select equivalent with deterministic Up/Down selection, Enter apply, Escape/Back cancel, and optional letter-based search on PC.

#### Scenario: Country list navigation
- **WHEN** the selector is open and Down is activated
- **THEN** focus advances to the next supported country and the visible option is announced

#### Scenario: Country selection cancel
- **WHEN** the selector is closed without Enter
- **THEN** the previous region and provider results remain unchanged

### Requirement: Provider chips expose text and focus
Streaming and rent providers SHALL be text-labeled focusable controls or informative list items with visible focus where actionable. Provider meaning SHALL not depend on a logo, background image, color, or hover tooltip.

#### Scenario: Provider without logo is usable
- **WHEN** a provider result has no logo image
- **THEN** the provider's text label and category remain visible and accessible

#### Scenario: Provider row focus is visible
- **WHEN** a D-pad or keyboard user focuses a provider chip
- **THEN** the shared focus outline remains visible over the glass pane

### Requirement: Details states are announced
Country, providers, loading, no-results, error, and retry states SHALL be announced through an accessible live region without moving focus unexpectedly.

#### Scenario: Provider loading is announced
- **WHEN** the selected country or title changes
- **THEN** an availability loading status is announced

#### Scenario: Provider error preserves focus
- **WHEN** provider loading fails
- **THEN** the failure is announced and focus remains on the country selector or Retry control
