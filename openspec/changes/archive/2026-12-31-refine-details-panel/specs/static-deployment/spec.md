# Spec Delta

## MODIFIED Requirements

### Requirement: Data providers are attributed
The Watch body SHALL end with a visible informational plate reading "Data from TMDB and JustWatch. This product uses the TMDB API but is not endorsed or certified by TMDB." A small local TMDB mark SHALL precede the first "TMDB" and a small local JustWatch mark SHALL precede "JustWatch". The page metadata SHALL keep crediting TMDB and IMDb as the fallback source. Keyless builds SHALL NOT show the plate.

#### Scenario: Attribution is present
- **WHEN** the board page opens Details on Watch in a TMDB-enabled build
- **THEN** the plate shows the exact notice with one TMDB mark and one JustWatch mark
- **AND** the page metadata credits TMDB and IMDb

#### Scenario: Marks are decorative and local
- **WHEN** the attribution plate renders
- **THEN** both marks load from the site's own origin, have empty alternative text, are not focusable, and measure one text line in height

#### Scenario: Keyless build hides the plate
- **WHEN** Watch opens in a build without a valid TMDB key
- **THEN** no TMDB notice or brand mark is rendered

### Requirement: Provider source is disclosed
Every Details surface that presents watch-provider availability SHALL disclose the current provider-data source and any attribution required by that source, without claiming ownership or guaranteeing current availability. Only the TMDB and JustWatch attribution marks MAY be displayed; provider logos MUST NOT be fetched or displayed.

#### Scenario: Providers are shown
- **WHEN** the Details panel renders one or more provider chips
- **THEN** the attribution plate accompanies the Watch section

#### Scenario: Provider logos are not used
- **WHEN** the application renders provider results that include logo paths
- **THEN** no provider logo asset is fetched or displayed and only the two attribution marks appear
