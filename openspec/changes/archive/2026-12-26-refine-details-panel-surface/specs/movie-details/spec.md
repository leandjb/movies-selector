# Spec Delta

## ADDED Requirements

### Requirement: Details side panel has two tabs
The Details side panel SHALL expose exactly `Watch` and `About`. It SHALL NOT render a Links tab or Links tabpanel.

#### Scenario: Panel opens
- **WHEN** a movie card opens Details
- **THEN** the tablist contains Watch and About only, with one selected tab

### Requirement: About omits duplicated identity and cast
About SHALL NOT repeat the panel title, panel metadata, poster, year, TMDB score, or cast. It SHALL show only available Duration, Genres, Story overview, and an optional trailer action.

#### Scenario: Full details are available
- **WHEN** TMDB provides runtime, genres, overview, and trailer
- **THEN** About renders one Duration chip, genre chips, the overview, and the trailer action without duplicated identity fields

#### Scenario: Detail fields are unavailable
- **WHEN** runtime, genres, overview, and trailer are unavailable
- **THEN** About omits unavailable sections and shows an honest brief state without fabricated values

### Requirement: Panel provides one fixed source action
The panel SHALL expose one fixed external source action outside the tablist. It SHALL link to the TMDB page when a resolved TMDB reference exists and SHALL otherwise link to IMDb.

#### Scenario: TMDB reference exists
- **WHEN** the selected title has a resolved TMDB page
- **THEN** the source action opens that TMDB URL in a new tab

#### Scenario: TMDB reference is unavailable
- **WHEN** only an IMDb identity is available
- **THEN** the source action opens the title's IMDb URL in a new tab

### Requirement: Watch renders country-specific platform chips
Watch SHALL render country selection above separate Streaming and Rent chip groups. Each available provider SHALL be an operable chip-link, and each empty group SHALL render short country-specific copy.

#### Scenario: Both provider groups have entries
- **WHEN** the selected country has Streaming and Rent providers
- **THEN** each provider appears once in its correct chip group

#### Scenario: A group is empty
- **WHEN** one provider category has no entries
- **THEN** the category shows an honest empty state without Retry and without fabricated chips
