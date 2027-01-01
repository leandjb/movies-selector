# watch-availability Specification

## Purpose
Provides bounded, country-specific streaming and rental availability for a selected title without IP geolocation, provider logos, a backend, or fabricated provider data.

## Requirements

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
