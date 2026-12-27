# Spec Delta

## Purpose

Provides stable country selection and country-specific streaming and rent availability for the currently selected board title.

## ADDED Requirements

### Requirement: Country control shows name and ISO code
The country control SHALL display the selected country's English name and uppercase ISO 3166-1 code together. The initial known fallback SHALL be `Colombia (CO)`, including when region loading fails.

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

### Requirement: Country selection closes deterministically
The country popover SHALL have one persistent controller and SHALL close immediately after pointer, touch, keyboard, or D-pad confirmation. Selecting a country MUST NOT remount duplicate listeners or reopen the popover as a side effect of provider loading.

#### Scenario: Pointer selection closes the popover
- **WHEN** the visitor activates a Spain or Russia option with pointer or touch
- **THEN** the popover becomes hidden
- **AND** focus returns to the country control

#### Scenario: Keyboard selection closes the popover
- **WHEN** the visitor confirms a country with Enter
- **THEN** the popover closes
- **AND** no duplicate selection callback runs

#### Scenario: Cancel preserves the prior country
- **WHEN** the visitor presses Escape or Back in the open popover
- **THEN** the previous country remains selected
- **AND** focus returns to the country control

### Requirement: Country change refreshes only the current title
After confirmation, the application SHALL persist the ISO code, clear old provider rows, and refresh availability for the current title and country. Responses for an older title, country, or generation MUST NOT update the panel.

#### Scenario: Spain refreshes the current title
- **WHEN** the visitor selects Spain for the current title
- **THEN** the stored ISO code is `ES`
- **AND** providers for Spain replace providers from the previous country

#### Scenario: Russia replaces Spain
- **WHEN** the visitor changes from Spain to Russia
- **THEN** the panel shows loading state for Russia
- **AND** no Spain response may update the Russia view

#### Scenario: Rapid switches render only the final country
- **WHEN** the visitor switches Spain to Russia to Spain before requests settle
- **THEN** only the final Spain state renders
- **AND** stale title/country work is canceled or invalidated

### Requirement: Each provider category distinguishes empty data
Streaming and Rent SHALL render independent empty messages after a successful response that lacks entries for that category. An empty category SHALL retain the selected country in its message and SHALL NOT display Retry.

#### Scenario: Streaming is empty but Rent is populated
- **WHEN** Spain returns no streaming entries and one or more Rent entries
- **THEN** Streaming shows `No streaming services are listed for Spain (ES).`
- **AND** Rent renders its provider chips without a failure state

#### Scenario: Rent is empty but Streaming is populated
- **WHEN** Russia returns no rent entries and one or more Streaming entries
- **THEN** Rent shows `No rental services are listed for Russia (RU).`
- **AND** Streaming renders its provider chips

#### Scenario: Both categories are empty
- **WHEN** the selected country has neither Streaming nor Rent entries
- **THEN** both category-specific empty messages render
- **AND** the selected country remains visible

### Requirement: Provider failure is not an empty result
A failed provider request SHALL show a country-specific error and Retry action, clear stale providers, and preserve the selected country. Retry SHALL use the same current title and country.

#### Scenario: Russia provider request fails
- **WHEN** provider loading for Russia fails
- **THEN** the panel shows `Watch availability could not be loaded for Russia (RU).`
- **AND** Retry is visible

#### Scenario: Retry succeeds
- **WHEN** the visitor activates Retry after a provider failure
- **THEN** the request repeats for the current title and country
- **AND** the error is removed after successful empty or populated rendering

### Requirement: Spain and Russia are verified across media types
Automated acceptance coverage SHALL verify Spain and Russia for a movie and a series, including populated, partial-empty, empty, failure, and Retry states.

#### Scenario: Movie is checked in both countries
- **WHEN** acceptance tests load a movie and select Spain, then Russia
- **THEN** each country renders its own fixture or honest state

#### Scenario: Series is checked in both countries
- **WHEN** acceptance tests load a series and select Spain, then Russia
- **THEN** the same observable guarantees hold for the series provider endpoint
