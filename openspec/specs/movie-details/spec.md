# movie-details Specification

## Purpose

Provides a details page for any movie identified by an IMDb title id, combining TMDB's rich metadata with IMDb's own title data, so visitors can make the case for a film beyond its card.

## Requirements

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

### Requirement: Details page shows a TMDB section
When TMDB resolves the id, the page SHALL show a TMDB section with the title, year, poster, backdrop, score, overview, genres, runtime (or episode runtime for TV), up to ten top-billed cast members, a trailer link when TMDB lists a YouTube trailer, and a link to the title's TMDB page.

#### Scenario: TMDB section renders for a movie
- **WHEN** TMDB returns full details for the id
- **THEN** the TMDB section shows each available field and omits fields TMDB does not provide

#### Scenario: Trailer link opens safely
- **WHEN** TMDB lists a YouTube trailer
- **THEN** a trailer link is shown that opens in a new tab with `rel="noopener noreferrer"`

#### Scenario: TMDB unavailable
- **WHEN** TMDB fails or has no match for the id
- **THEN** the TMDB section shows a "not available on TMDB" message and the IMDb section still renders

### Requirement: Details page shows an IMDb section
The page SHALL show an IMDb section with the title, year, and poster from IMDb's suggestion endpoint and a link to the title's IMDb page. The IMDb link MUST render from the id even when the IMDb request fails.

#### Scenario: IMDb section renders
- **WHEN** the IMDb suggestion endpoint returns usable fields for the id
- **THEN** the IMDb section shows the IMDb title, year, poster, and IMDb link

#### Scenario: IMDb request fails
- **WHEN** the IMDb request fails
- **THEN** the IMDb section shows placeholder dashes and still shows a working IMDb link

### Requirement: Details page reflects board membership
The page SHALL show whether the movie is on the visitor's board. It SHALL offer an "Add to board" control when the movie is not on the board and the board has free slots, using the same add pipeline and limits as the board page, and SHALL always provide a link back to the board.

#### Scenario: Movie not on the board can be added
- **WHEN** the visitor opens details for a movie not on a board with free slots and activates "Add to board"
- **THEN** the movie is added to the persisted board and the control changes to an "On your board" state

#### Scenario: Full board blocks adding
- **WHEN** the board already holds 9 movies
- **THEN** the "Add to board" control is disabled and explains that the board is full

#### Scenario: Back link returns to the board
- **WHEN** the visitor activates the back link
- **THEN** the board page opens with its persisted state intact

### Requirement: Details page never fabricates data
Fields that no source provides SHALL be omitted or shown as placeholder dashes, and the page MUST NOT display invented values.

#### Scenario: Both sources fail
- **WHEN** TMDB and IMDb both fail for a valid id
- **THEN** both sections show their failure states, the IMDb link still renders, and no title, year, score, or overview is invented
