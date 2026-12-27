# Spec Delta

## Purpose

Provides bounded, country-specific streaming and rental availability for a selected title without IP geolocation, provider logos, a backend, or fabricated provider data.

## ADDED Requirements

### Requirement: Country selection follows a deterministic priority
The application SHALL choose a country from a valid saved ISO region first, then a supported browser-locale region, and finally Colombia (`CO`). The application MUST NOT inspect, transmit, or persist an IP address.

#### Scenario: Saved country is valid
- **WHEN** a supported country code is stored
- **THEN** that country is selected regardless of the browser locale

#### Scenario: Browser locale contains a supported region
- **WHEN** no country is saved and `navigator.languages` contains a two-letter region supported by TMDB
- **THEN** that region is suggested and selected

#### Scenario: Browser locale has no supported region
- **WHEN** no saved country exists and browser locales do not provide a supported region
- **THEN** Colombia (`CO`) is selected

#### Scenario: IP location is unavailable
- **WHEN** provider availability is loaded
- **THEN** no IP lookup request or geolocation permission is required

### Requirement: Country list comes from supported TMDB regions
The country dropdown SHALL be populated from TMDB-supported regions, limited to 250 normalized entries. Every selectable entry SHALL have a non-empty display name and an uppercase two-letter ISO code.

#### Scenario: Region list normalizes
- **WHEN** TMDB returns supported regions
- **THEN** only valid unique two-letter entries are sorted and exposed in the selector

#### Scenario: Region response exceeds the limit
- **WHEN** a response contains more than 250 valid regions
- **THEN** excess entries are not materialized and the bounded error or pagination policy is shown

#### Scenario: Region loading fails
- **WHEN** the region request times out, fails, or exceeds its size limit
- **THEN** the selected default remains usable and the dropdown exposes Retry plus Open on TMDB

### Requirement: Country choice persists locally
After the visitor selects a country, only that ISO code SHALL persist under a dedicated local-storage key. No locale history, IP data, or provider data SHALL be persisted.

#### Scenario: Country survives reload
- **WHEN** a visitor selects Argentina and reloads the page
- **THEN** Argentina remains the selected country

#### Scenario: Stored country is malformed
- **WHEN** the stored value is not a supported two-letter ISO code
- **THEN** the value is ignored and normal country resolution runs

### Requirement: Provider requests use the selected title and country
The application SHALL request watch-provider data only for the currently selected title and active country. Changing selection SHALL cancel or ignore stale provider requests and SHALL not fetch all board movies eagerly.

#### Scenario: Details opens
- **WHEN** a movie is selected and its Details Watch tab is opened
- **THEN** only that title's providers for the active country are requested

#### Scenario: Country changes
- **WHEN** the visitor selects a different country
- **THEN** the previous provider request is canceled or ignored and one new request is started

#### Scenario: Unrelated cards remain idle
- **WHEN** one title's provider state is loading
- **THEN** provider requests are not started for every other board card

### Requirement: Providers render as bounded text chips
Streaming and rent providers SHALL render as text chips, with no provider logos or provider images. Each category SHALL show at most 12 unique normalized entries, and unknown or duplicate providers SHALL be omitted.

#### Scenario: Providers render
- **WHEN** TMDB lists streaming and rent entries for a country
- **THEN** the panel shows up to 12 unique text chips in each category

#### Scenario: No providers exist
- **WHEN** TMDB has no streaming or rent provider for the selected country
- **THEN** an explicit no-availability message is shown without fabricating a provider

#### Scenario: Provider logos are ignored
- **WHEN** the response includes provider logos or image paths
- **THEN** the UI renders text labels only and does not create provider image nodes

### Requirement: Provider states are explicit and non-destructive
Loading, supported-country, no-provider, request-error, keyless-build, and retry states SHALL be distinct. Availability failure SHALL not mutate the board, votes, or persisted country.

#### Scenario: TMDB key is unavailable
- **WHEN** Watch is opened in a keyless build
- **THEN** the panel explains that availability cannot be loaded and preserves the TMDB page link

#### Scenario: Provider request fails
- **WHEN** the selected title or country request fails
- **THEN** the panel shows Retry and keeps the selected country

### Requirement: Country and provider controls are D-pad operable
The country selector SHALL support Up/Down, Enter, Escape/Back, and keyboard letter search where supported. Provider chips SHALL be reachable in visual order with visible focus.

#### Scenario: Select a country with D-pad
- **WHEN** the country list is open and the visitor moves Down then Enter
- **THEN** the next region is selected, persisted, and provider loading begins

#### Scenario: Cancel country selection
- **WHEN** Escape or Back is activated inside the open selector
- **THEN** the selector closes and the previously selected country remains unchanged

#### Scenario: Navigate provider chips
- **WHEN** provider chips are available
- **THEN** Left/Right follows their visual row and Enter opens the bounded provider destination or details action
