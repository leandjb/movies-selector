# Spec Delta

## ADDED Requirements

### Requirement: Country selection supports equivalent input methods
Opening, navigating, confirming, and canceling the country popover SHALL be equivalent by pointer, touch, keyboard, and D-pad. Every option SHALL have a visible focus state and a name that includes country name and ISO code.

#### Scenario: Pointer and keyboard select the same country
- **WHEN** separate tests select Spain by click and by Enter
- **THEN** both paths update the same country text and provider state
- **AND** both close the popover

#### Scenario: D-pad confirms Russia
- **WHEN** a D-pad user moves to Russia and confirms it
- **THEN** focus returns to `#country-control`
- **AND** the control displays `Russia (RU)`

### Requirement: Country and provider state is announced without moving focus
Country confirmation, provider loading, populated results, empty categories, and provider failure SHALL be announced through polite status text. These updates MUST NOT move focus away from the country control or current provider unless the visitor initiates navigation.

#### Scenario: Country change announces loading
- **WHEN** a country is confirmed
- **THEN** a live region announces the loading state
- **AND** focus remains on the country control

#### Scenario: Failure keeps focus stable
- **WHEN** provider loading fails
- **THEN** the error and Retry action are announced
- **AND** focus remains on the country control or current action

### Requirement: A country popover cannot retain hidden focus
Canceling or applying a country SHALL hide the popover and SHALL move focus to the visible country control. Hidden option rows MUST NOT remain tabbable or receive D-pad commands.

#### Scenario: Cancel restores visible focus
- **WHEN** Back or Escape closes the country popover
- **THEN** no hidden option retains focus
- **AND** focus returns to the visible control

#### Scenario: Apply restores visible focus
- **WHEN** Enter, click, or touch confirms a country
- **THEN** the selected option is removed from the focus path
- **AND** the country control receives focus
