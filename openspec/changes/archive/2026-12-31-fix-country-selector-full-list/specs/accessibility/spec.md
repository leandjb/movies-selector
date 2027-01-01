# Spec Delta

## MODIFIED Requirements

### Requirement: Country selector is keyboard and D-pad operable
The country selector SHALL use a visible custom listbox, not a native select, with deterministic Up/Down selection that wraps at both ends, Enter apply, Escape/Back cancel, and letter-based search on physical keyboards.

#### Scenario: Country list navigation
- **WHEN** the selector is open and Down is activated
- **THEN** focus advances to the next supported country and the visible option is announced

#### Scenario: Country selection cancel
- **WHEN** the selector is closed without Enter
- **THEN** the previous region and provider results remain unchanged

#### Scenario: D-pad reaches the ends of the list
- **WHEN** Colombia is active and the visitor presses Up repeatedly
- **THEN** focus reaches Albania, then wraps to Zimbabwe and continues to Zambia
- **AND** Enter applies Zambia

#### Scenario: Letter search reaches Argentina
- **WHEN** a physical keyboard user types `a` then `r`
- **THEN** focus moves to Argentina

### Requirement: Country popover does not retain hidden focus or reflow
Opening the country list SHALL create an overlay that fills the Watch body below the fixed Details header, with a `Choose country` heading and the current country centered. The active option SHALL always be fully visible with a complete focus indicator. Cancel and apply SHALL close it, return focus to the country control, and prevent provider loading from changing the panel height.

#### Scenario: Country selection is applied
- **WHEN** a country is confirmed by pointer, touch, keyboard, or D-pad
- **THEN** the popover closes, focus returns to the country control, and provider chips refresh without moving the panel

#### Scenario: Country selection is canceled
- **WHEN** Escape or Back is activated inside the open popover
- **THEN** the prior country remains selected and focus returns to the visible country control

#### Scenario: Popover fills the Watch body
- **WHEN** the popover opens at 1280x720, 1920x1080, and 2560x1440
- **THEN** its rectangle equals the Watch body rectangle, the Details header stays visible, and the current country is centered

#### Scenario: Active option stays visible
- **WHEN** the visitor moves the active option with Up, Down, or a letter key
- **THEN** the active option is fully inside the listbox viewport with all four focus edges visible
