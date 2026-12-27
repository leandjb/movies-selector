# Spec Delta

## ADDED Requirements

### Requirement: Two-tab Details navigation is spatially explicit
Left and Right SHALL move only between Watch and About. Down SHALL enter the active body, Up or lateral navigation SHALL return to the active tab as declared, and Enter SHALL activate actionable controls.

#### Scenario: Tabs are traversed
- **WHEN** a keyboard or D-pad visitor uses Left or Right on a Details tab
- **THEN** focus moves between Watch and About only

#### Scenario: Source action is independent
- **WHEN** a visitor reaches and activates the fixed source action
- **THEN** the external URL opens and the active tab remains unchanged

### Requirement: Country popover does not retain hidden focus or reflow
Opening the country list SHALL create a bounded overlay above the Watch body. Cancel and apply SHALL close it, return focus to the country control, and prevent provider loading from changing the panel height.

#### Scenario: Country selection is applied
- **WHEN** a country is confirmed by pointer, touch, keyboard, or D-pad
- **THEN** the popover closes, focus returns to the country control, and provider chips refresh without moving the panel

#### Scenario: Country selection is canceled
- **WHEN** Escape or Back is activated inside the open popover
- **THEN** the prior country remains selected and focus returns to the visible country control

### Requirement: Fixed panel regions retain complete focus
The Details Close, tabs, body controls, provider chips, trailer action, and fixed source action SHALL retain complete focus indicators while only the active body scrolls.

#### Scenario: A long About body scrolls
- **WHEN** the About content exceeds the body height and a visitor scrolls by D-pad
- **THEN** the header, tabs, Close, and source action remain fixed and the active element stays visible with a complete ring
