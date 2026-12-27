# Spec Delta

## ADDED Requirements

### Requirement: Full Details live in the selected card side panel
The board SHALL render complete movie or series Details in one side panel with About, Watch, and Links tabs. About SHALL show every available title, year, score, runtime, genre, overview, poster, and top-cast field without navigating to another page.

#### Scenario: A selected movie opens complete Details
- **WHEN** the visitor activates a ready board card
- **THEN** the selected card remains on the board and the panel loads all available TMDB or IMDb fallback fields

#### Scenario: Full TMDB details are unavailable
- **WHEN** TMDB basic identity loads but the full Details request fails
- **THEN** the panel preserves the available basic facts and omits unavailable fields without fabricated values

### Requirement: Details synchronize with card selection
When the panel is open and the selected card changes, the panel SHALL immediately clear the prior content and render the new card's basic identity before asynchronous data loads. Stale responses for the prior card MUST NOT update the panel.

#### Scenario: Click selects another card
- **WHEN** the visitor clicks another card while Details is open
- **THEN** the panel title and loading state immediately change to that card

#### Scenario: D-pad selects another card
- **WHEN** the visitor uses Left or Right on the carousel while Details is open
- **THEN** the panel follows the selected card and focus remains on that card

#### Scenario: A stale response arrives
- **WHEN** Details for the prior card finishes after another card is selected
- **THEN** the stale response is ignored and does not change panel content

### Requirement: Legacy references open the board panel
Valid legacy IMDb and TMDB `/movie/` references SHALL redirect to the board and open the Details panel for that title. The temporary detail context MAY offer Add to board while preserving the current shortlist.

#### Scenario: A legacy IMDb link opens
- **WHEN** a visitor opens `/movie/?id=tt0113277`
- **THEN** the static compatibility page redirects to the board and the panel opens for that IMDb id

#### Scenario: A title is not on the board
- **WHEN** a valid legacy reference names a title absent from a board with free capacity
- **THEN** the panel shows its Details and an Add to board action using the existing board pipeline

#### Scenario: A legacy TMDB title has no IMDb id
- **WHEN** a valid TMDB reference resolves without an IMDb id
- **THEN** the board shows a plain-English error and no card is added

### Requirement: Country initialization is deterministic
The country control SHALL start from a valid saved supported ISO code. If no valid saved code exists, the control SHALL use `CO` regardless of browser language or locale.

#### Scenario: Fresh storage opens in Colombia
- **WHEN** browser languages contain MX, ES, RU, or AR but no valid region is saved
- **THEN** the selected country is CO

#### Scenario: Saved country is valid
- **WHEN** a supported valid country is saved
- **THEN** that country is restored and used for providers

#### Scenario: Saved country is invalid
- **WHEN** a saved country is malformed or unsupported
- **THEN** the country falls back to CO without overwriting unrelated storage

### Requirement: Region failure never opens an empty selector
The country selector SHALL open only when supported region rows exist. A region request failure SHALL keep the selector hidden, show plain-English recovery copy, and expose Retry for regions.

#### Scenario: Region request fails
- **WHEN** supported regions cannot be loaded
- **THEN** no empty strip opens, the selected country remains CO, and Retry reloads regions

#### Scenario: Region retry succeeds
- **WHEN** Retry completes after a region failure
- **THEN** the country list populates and the next open action renders supported ISO rows

### Requirement: Panel data remains honest
The panel MUST NOT invent a title, year, score, overview, cast member, trailer, or provider. If a source is unavailable, the panel SHALL omit the field or show a short honest unavailable state.

#### Scenario: Both metadata sources fail
- **WHEN** TMDB and IMDb cannot provide usable data for a valid board title
- **THEN** the panel shows an honest error state, preserves any existing card facts, and keeps a usable IMDb link

## REMOVED Requirements

### Requirement: Details page is addressed by IMDb id
**Reason**: The independent Details page is replaced by the board side panel.
**Migration**: Redirect valid `/movie/` references to the board and open the panel.

### Requirement: Details page shows a TMDB section
**Reason**: TMDB Details are rendered by the side-panel About and Links tabs.
**Migration**: Preserve each available field in the panel replacement scenarios.

### Requirement: Details page shows an IMDb section
**Reason**: IMDb fallback data and links are rendered inside the side panel.
**Migration**: Preserve fallback data and the always-available IMDb action in Links.

### Requirement: Details page reflects board membership
**Reason**: The board and side panel share one mounted state rather than a separate route.
**Migration**: Board-owned cards remain present, and temporary legacy contexts MAY show Add to board.
