# Spec Delta

## ADDED Requirements

### Requirement: Country list renders every supported region
The open country popover SHALL render every normalized TMDB-supported region, up to the 250-entry limit, as options in one natively scrollable listbox. It SHALL NOT render only a window of regions around the selection. Regions outside the TMDB-supported list SHALL NOT be offered.

#### Scenario: First and last regions are reachable by pointer
- **WHEN** the popover opens with Colombia selected and the 139-region list
- **THEN** options for `Argentina (AR)`, `Zambia (ZM)`, and `Zimbabwe (ZW)` exist in the listbox
- **AND** scrolling to the top and the bottom exposes them for click and touch selection

#### Scenario: Pointer selects Zambia
- **WHEN** the visitor scrolls to Zambia and clicks or taps it
- **THEN** Zambia is applied and persisted, the popover closes, and focus returns to the country control

### Requirement: Left and Right are inert in the country popover
While the country popover is open, Left and Right SHALL be consumed without effect: focus, the active option, the selected country, and the Details panel state SHALL remain unchanged.

#### Scenario: Visitor presses Left and Right
- **WHEN** the popover is open on Colombia and the visitor presses Left, then Right
- **THEN** the active option stays Colombia, focus stays on that option, the popover stays open, and Details stays open
