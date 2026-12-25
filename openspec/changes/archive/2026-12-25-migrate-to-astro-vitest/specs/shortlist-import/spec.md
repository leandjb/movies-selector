# Spec Delta

## MODIFIED Requirements

### Requirement: Cards hydrate with fetched IMDb data
Each card SHALL display the portrait, title, and release year of the movie identified by its IMDb title id, resolved from TMDB first and IMDb as fallback, plus the TMDB score when TMDB resolved it. While details are loading the card SHALL show a loading placeholder. If details cannot be fetched, the card MUST remain with placeholder dashes and MUST NOT display a fabricated title, year, or score.

#### Scenario: Card fills in after details load
- **WHEN** details for an added movie finish loading successfully from TMDB
- **THEN** the card shows the movie's portrait, title, release year, and score

#### Scenario: Fallback card omits the score
- **WHEN** details for an added movie load from the IMDb fallback
- **THEN** the card shows the portrait, title, and release year, and no score

#### Scenario: Card shows placeholders while loading
- **WHEN** a card has been created but its details have not yet loaded
- **THEN** the card shows a loading state instead of blank or broken content

#### Scenario: Failed fetch leaves placeholders
- **WHEN** details for a card cannot be fetched
- **THEN** the card remains on the board with placeholder dashes for the missing values

### Requirement: Cards show a year badge and an IMDb link
Each hydrated card SHALL display a badge row with the release year, the TMDB score when available, an "IMDb" link to the title's IMDb page, a "TMDB" link to the title's TMDB page when TMDB resolved it, and a "Details" link to the movie's details page. External links MUST use `target="_blank"` with `rel="noopener noreferrer"`. The details link MUST open in the same tab.

#### Scenario: Hydrated card shows the full badge row
- **WHEN** a card's details load from TMDB
- **THEN** the badge row shows the year, the score, an IMDb link, a TMDB link, and a Details link

#### Scenario: IMDb-fallback card omits TMDB items
- **WHEN** a card's details load from the IMDb fallback
- **THEN** the badge row shows the year, an IMDb link, and a Details link, and shows neither a score nor a TMDB link

#### Scenario: IMDb link opens safely in a new tab
- **WHEN** the visitor activates a card's IMDb link
- **THEN** the movie's IMDb title page opens in a new tab without granting the page access to the opener context

#### Scenario: TMDB link opens safely in a new tab
- **WHEN** the visitor activates a card's TMDB link
- **THEN** the movie's TMDB page opens in a new tab without granting the page access to the opener context

#### Scenario: Details link stays in the tab
- **WHEN** the visitor activates a card's Details link
- **THEN** the movie's details page opens in the same tab

#### Scenario: Badge row renders even when details fail
- **WHEN** a card's details cannot be fetched
- **THEN** the year shows a placeholder while the IMDb link and the Details link still render from the movie's id

### Requirement: Board persists per browser
The board (movies and their fetched details) SHALL persist across page reloads using local storage under the key `shortlistBoard.v1`, with no backend or account. On load, the page SHALL restore the persisted board, including boards saved by the previous vanilla version of the site; movies whose details never loaded MAY be retried. Unknown or malformed stored entries SHALL be discarded without breaking the rest of the board.

#### Scenario: Board survives a reload
- **WHEN** the visitor builds a board and reloads the page
- **THEN** the same movies and their details are restored

#### Scenario: Board saved by the previous version is restored
- **WHEN** the page loads with a `shortlistBoard.v1` value written by the previous version (entries with `id`, `title`, `year`, `rating`, `posterUrl`, `status`)
- **THEN** every movie appears in the same order with its stored title, year, and poster, and keeps its stored status

#### Scenario: Legacy movies are enriched in the background
- **WHEN** a restored ready movie has no TMDB data
- **THEN** the page fetches its TMDB details through the queue and adds the score and TMDB link when found, without changing the card's order or ready status

#### Scenario: Malformed entries are discarded
- **WHEN** the stored board contains an entry without a string `id` alongside valid entries
- **THEN** the invalid entry is dropped and every valid entry is restored
