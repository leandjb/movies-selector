# Spec Delta

## ADDED Requirements

### Requirement: Watch-provider data does not add a backend or IP service
The static site SHALL obtain supported regions and watch providers through the existing TMDB browser client and SHALL NOT call an IP geolocation service or require a server route for country selection.

#### Scenario: Country is selected without IP lookup
- **WHEN** a visitor opens provider availability
- **THEN** the site uses saved locale/TMDB-region data and issues no request to an IP geolocation host

#### Scenario: Static hosting remains sufficient
- **WHEN** the site is deployed on GitHub Pages
- **THEN** country, provider, and Details behavior requires only the configured browser-side TMDB client and static assets

### Requirement: Provider source is disclosed
Every page or Details surface that presents watch-provider availability SHALL disclose the current provider-data source and any attribution required by that source, without claiming ownership or guaranteeing current availability.

#### Scenario: Providers are shown
- **WHEN** the Details panel renders one or more provider chips
- **THEN** a visible data-source disclosure accompanies the Watch section

#### Scenario: Provider logos are not used
- **WHEN** the application renders provider results
- **THEN** no provider logo asset is fetched or displayed and only required text attribution remains

### Requirement: Keyless builds degrade honestly
A build without a valid TMDB key SHALL not make provider, region, or IP requests. It SHALL preserve the Details route and available fallback content while explaining that watch availability is unavailable.

#### Scenario: Keyless Watch tab
- **WHEN** Watch is opened in a keyless build
- **THEN** no region/provider request is issued and an availability-unavailable state is shown with a TMDB link
