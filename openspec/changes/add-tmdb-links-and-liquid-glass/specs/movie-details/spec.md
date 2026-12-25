# Spec Delta

## MODIFIED Requirements

### Requirement: Details page is addressed by IMDb id
The site SHALL serve a details page at the path `movie/` under the site base, identified by the query parameter `id` holding an IMDb title id (`tt` followed by 7 to 10 digits), or by the query parameter `tmdb` holding a TMDB reference in the form `movie-<digits>` or `tv-<digits>`. A TMDB reference SHALL be resolved to its IMDb id before the page loads details. The page MUST work for any valid id on static hosting, including ids that were not known when the site was built.

#### Scenario: Valid id loads the page
- **WHEN** the visitor opens `movie/?id=tt0111161`
- **THEN** the details page renders and starts loading details for `tt0111161`

#### Scenario: Valid TMDB reference loads the page
- **WHEN** the visitor opens `movie/?tmdb=movie-278` in a build with a TMDB key
- **THEN** the page resolves the IMDb id of TMDB movie 278 and loads the details for that title

#### Scenario: TMDB reference without a key is rejected
- **WHEN** the visitor opens `movie/?tmdb=movie-278` in a keyless build
- **THEN** the page shows an error state that says TMDB links need a TMDB key, with a link back to the board, and issues no TMDB request

#### Scenario: Invalid id is rejected
- **WHEN** the visitor opens `movie/` with a missing or malformed `id` and no valid `tmdb` reference
- **THEN** the page shows an error state with a link back to the board and issues no network request
