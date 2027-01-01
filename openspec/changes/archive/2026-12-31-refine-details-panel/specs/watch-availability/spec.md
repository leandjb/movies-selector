# Spec Delta

## MODIFIED Requirements

### Requirement: Country control shows name and ISO code
The country control SHALL display the selected country's English name and uppercase ISO 3166-1 code together without a separate visible label. It SHALL span the full width of its row at a constant size, SHALL truncate only the name with an ellipsis, and SHALL always show the ISO code and a decorative chevron. Its accessible name SHALL be `Country: <name> (<ISO>)`. The initial known fallback SHALL be `Colombia (CO)`, including when region loading fails.

#### Scenario: Spain is selected
- **WHEN** the visitor selects Spain
- **THEN** the control displays `Spain (ES)`
- **AND** its accessible name identifies the same country

#### Scenario: Russia is selected
- **WHEN** the visitor selects Russia
- **THEN** the control displays `Russia (RU)`
- **AND** its accessible name identifies the same country

#### Scenario: Regions are unavailable
- **WHEN** supported-region loading fails without a valid saved country
- **THEN** the control displays `Colombia (CO)`
- **AND** the region error and Retry state remain visible

#### Scenario: Long names keep the control size
- **WHEN** the selection changes from `Cuba (CU)` to `Democratic Republic of the Congo (Kinshasa) (CD)`
- **THEN** the control rectangle is unchanged, stays on one line, and still shows `(CD)` and the chevron
- **AND** its accessible name is `Country: Democratic Republic of the Congo (Kinshasa) (CD)`

### Requirement: Each provider category distinguishes empty data
Streaming and Rent SHALL render independent empty messages after a successful response that lacks entries for that category. Each empty category SHALL read `None listed in this country.` and SHALL NOT display Retry. Both categories SHALL remain rendered when both are empty, and the selected country SHALL remain visible in the country control.

#### Scenario: Streaming is empty but Rent is populated
- **WHEN** Spain returns no streaming entries and one or more Rent entries
- **THEN** Streaming shows `None listed in this country.`
- **AND** Rent renders its provider chips without a failure state

#### Scenario: Rent is empty but Streaming is populated
- **WHEN** Russia returns no rent entries and one or more Streaming entries
- **THEN** Rent shows `None listed in this country.`
- **AND** Streaming renders its provider chips

#### Scenario: Both categories are empty
- **WHEN** the selected country has neither Streaming nor Rent entries
- **THEN** both category headings render, each with `None listed in this country.`
- **AND** the selected country remains visible in the country control

### Requirement: Country and provider controls are D-pad operable
The country selector SHALL support Up/Down, Enter, Escape/Back, and keyboard letter search where supported. Provider chips SHALL be reachable in visual order with visible focus through Up and Down page reading. Left and Right from a provider chip SHALL return to the active tab.

#### Scenario: Select a country with D-pad
- **WHEN** the country list is open and the visitor moves Down then Enter
- **THEN** the next region is selected, persisted, and provider loading begins

#### Scenario: Cancel country selection
- **WHEN** Escape or Back is activated inside the open selector
- **THEN** the selector closes and the previously selected country remains unchanged

#### Scenario: Navigate provider chips
- **WHEN** provider chips are available and the visitor presses Down from the country control
- **THEN** focus follows the chips in visual order and Enter opens the bounded provider destination
- **AND** Left or Right from a chip returns focus to the active tab

## ADDED Requirements

### Requirement: Watch never repeats visible status text
The Watch body SHALL NOT display the same sentence more than once. The live status region SHALL be visually hidden, SHALL announce loading, empty, error, and success states to assistive technology, and SHALL NOT be the only place where a visible state appears. A request error SHALL replace both categories with one visible message and Retry.

#### Scenario: United Arab Emirates has no providers
- **WHEN** Watch renders a successful empty response for United Arab Emirates (AE)
- **THEN** no visible sentence appears twice and the country name is visible only in the country control
- **AND** the hidden status region contains the empty-state announcement

#### Scenario: United Kingdom has streaming only
- **WHEN** Watch renders Disney Plus for Streaming and no Rent entries for United Kingdom (GB)
- **THEN** Rent shows `None listed in this country.` once and no other visible text repeats it

#### Scenario: Provider request fails
- **WHEN** the provider request fails
- **THEN** one visible failure message and Retry replace both categories
