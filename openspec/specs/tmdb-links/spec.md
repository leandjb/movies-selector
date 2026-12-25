# tmdb-links Specification

## Purpose

Lets visitors add movies from TMDB title links as well as IMDb links, on every path that adds a movie, while the board keeps one identity per movie: its IMDb title id.

## Requirements

### Requirement: TMDB title links are recognized
The system SHALL recognize a TMDB title link as a link on `themoviedb.org` whose path is `/movie/<digits>` or `/tv/<digits>`, with an optional locale segment before the media type, an optional slug after the id, and an optional query string or fragment. Links on other domains, other media types (for example `/person/`), and a bare number SHALL NOT be recognized.

#### Scenario: Canonical and slugged links are recognized
- **WHEN** the text contains `https://www.themoviedb.org/movie/278` or `https://www.themoviedb.org/tv/1396-breaking-bad`
- **THEN** each link is recognized with its media type and numeric id

#### Scenario: Localized and decorated links are recognized
- **WHEN** the text contains `https://www.themoviedb.org/es/movie/278-cadena-perpetua?language=es-ES`
- **THEN** the link is recognized as movie 278

#### Scenario: Other links are not recognized
- **WHEN** the text contains a `themoviedb.org/person/…` link, a TMDB link on another domain, or a bare number
- **THEN** no TMDB reference is recognized

### Requirement: A TMDB link resolves to the movie's IMDb id
The system SHALL resolve a recognized TMDB reference to its IMDb title id through TMDB, and the resulting card SHALL use that IMDb id as its identity. A TMDB link and an IMDb link for the same title MUST therefore be duplicates of each other. A TMDB title that has no IMDb id MUST NOT create a card.

#### Scenario: TMDB link creates the same card as the IMDb link
- **WHEN** the visitor submits a TMDB link whose title has an IMDb id and the board does not hold that movie
- **THEN** a card identified by that IMDb id is created and hydrates from TMDB

#### Scenario: TMDB and IMDb links are duplicates of each other
- **WHEN** a movie is on the board and the visitor submits the TMDB link of the same title, or the reverse
- **THEN** no second card is created and a duplicate message is shown

#### Scenario: Title without an IMDb id is rejected
- **WHEN** TMDB reports no IMDb id for the submitted title
- **THEN** no card is created and a message says the title has no IMDb id

#### Scenario: Resolution failure is reported
- **WHEN** TMDB answers with an error, a timeout, or no such title for a submitted link
- **THEN** no card is created, an error message is shown, and the board is unchanged

### Requirement: TMDB links need a configured TMDB key
When the build has no valid TMDB key, a submitted TMDB link SHALL be rejected with a message that names the missing key as the reason, and the system MUST NOT issue any TMDB request. IMDb links MUST keep working in that build.

#### Scenario: Keyless build rejects a TMDB link
- **WHEN** a keyless build receives a TMDB link
- **THEN** no card is created, no TMDB request is made, and the message says TMDB links need a TMDB key

#### Scenario: Keyless build still accepts IMDb links
- **WHEN** a keyless build receives an IMDb link
- **THEN** the card is created and hydrates from IMDb

### Requirement: Every add path accepts IMDb and TMDB links
The paste input, the gist import (URL, bare id, and the username picklist), and the text import SHALL all accept IMDb links and TMDB links, alone or mixed in one text, through one shared pipeline. Links SHALL be added in the order they appear, duplicates rejected, the 9-card limit enforced, and one summary reported.

#### Scenario: Mixed text imports in order
- **WHEN** a gist text file holds IMDb links and TMDB links on separate lines
- **THEN** every link that names a distinct movie is added in file order and none is reported as invalid

#### Scenario: Summary counts both link kinds
- **WHEN** an import holds new, duplicate, invalid, and over-limit links of both kinds
- **THEN** the summary reports the added, duplicate, invalid, and skipped counts

#### Scenario: Board limit applies to TMDB links
- **WHEN** the board holds 9 movies and a new TMDB link is submitted
- **THEN** no card is created and a board-full message is shown

#### Scenario: Resolution stays within the request budget
- **WHEN** a gist import holds several TMDB links
- **THEN** their TMDB lookups run through the bounded-concurrency queue and each link costs at most one TMDB request to obtain its IMDb id

### Requirement: Link inputs say which links they accept
The paste input SHALL be labelled and described so a visitor can tell that IMDb and TMDB title links are accepted, and the rejection message for unrecognized text SHALL name both kinds.

#### Scenario: Input advertises both link kinds
- **WHEN** the board page is rendered
- **THEN** the paste input's label and placeholder mention both IMDb and TMDB links

#### Scenario: Rejection names both kinds
- **WHEN** the visitor submits text that holds neither an IMDb link nor a TMDB link
- **THEN** the error message names both IMDb and TMDB title links
