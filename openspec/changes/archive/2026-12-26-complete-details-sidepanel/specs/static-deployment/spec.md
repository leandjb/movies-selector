# Spec Delta

## ADDED Requirements

### Requirement: Legacy Details paths redirect into the board
The static site SHALL retain `/movie/` as a compatibility entry point. A valid IMDb or TMDB reference SHALL redirect to a board URL that requests the side panel without rendering a separate interactive Details page.

#### Scenario: IMDb compatibility path
- **WHEN** `/movie/?id=tt0113277` is requested on the deployed static site
- **THEN** it redirects under the configured base path to the board and opens Details for that id

#### Scenario: TMDB compatibility path
- **WHEN** `/movie/?tmdb=movie-949` is requested in a keyed build
- **THEN** the compatibility path resolves the title and opens the same board side panel

#### Scenario: Keyless TMDB compatibility path
- **WHEN** `/movie/?tmdb=movie-949` is requested in a keyless build
- **THEN** the board shows a plain-English explanation that a TMDB title needs a key and does not send a TMDB request

### Requirement: Redirect pages have no duplicate UI
Compatibility pages SHALL contain no second navigation shell, Details form, footer, or data-fetching view. Their only visible fallback MAY be a short static link to the board when redirect scripting is unavailable.

#### Scenario: Redirect markup is inspected
- **WHEN** the built `/movie/` output is audited
- **THEN** it contains no independent Details UI and all primary paths begin with the configured base path
