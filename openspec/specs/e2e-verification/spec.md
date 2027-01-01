# e2e-verification Specification

## Purpose

Defines how The Shortlist proves its critical family movie-night journeys end to end: the canonical journey list, the requirement-to-test matrix across test levels, the hermetic cross-browser end-to-end level, and the non-blocking live smoke against the published site.

## Requirements

### Requirement: Critical journeys are listed in one matrix
The repository SHALL keep one machine-readable matrix of critical journeys. Each entry SHALL name its journey, the OpenSpec requirements it exercises, and the test names that prove it at the unit, integration, accessibility, and end-to-end levels. A level MAY be marked not applicable only with a recorded reason.

#### Scenario: Matrix lists every critical journey
- **WHEN** the critical-journey guard reads the matrix
- **THEN** it finds entries for:
  - first visit;
  - voter count;
  - voting;
  - winner reveal;
  - title search;
  - TMDB link;
  - IMDb link;
  - Gist import;
  - GitHub username import;
  - board capacity;
  - remove and Clear all;
  - Details and watch availability;
  - failure recovery;
  - persistence and blocked storage;
  - TV remote session;
  - phone portrait session.

#### Scenario: A named test is missing
- **WHEN** a matrix entry names a test that no test file defines
- **THEN** the guard fails and reports the journey, level, and missing test name

#### Scenario: A level is skipped without a reason
- **WHEN** a matrix entry leaves the unit, integration, accessibility, or end-to-end level empty without a recorded reason
- **THEN** the guard fails and reports the journey and level

### Requirement: Every critical journey has end-to-end proof
Every critical journey SHALL have at least one end-to-end test. The test SHALL drive the built production site through a real browser using only user-visible controls, keyboard, remote keys, or touch. It SHALL assert the user-visible outcome and that no page error occurred.

#### Scenario: End-to-end coverage is complete
- **WHEN** the critical-journey guard compares the matrix with the end-to-end test names
- **THEN** every journey has at least one end-to-end test

#### Scenario: A page error fails a journey
- **WHEN** an end-to-end journey completes its steps but the page raised an uncaught error
- **THEN** the journey fails and reports the error message

### Requirement: The end-to-end level is hermetic
The blocking end-to-end level SHALL answer every TMDB, IMDb transport, GitHub, and image request from recorded fixtures. It SHALL fail any request to an unrecorded third-party URL. It SHALL NOT depend on a real API key or on live service availability.

#### Scenario: Unrecorded request fails loudly
- **WHEN** the site requests a third-party URL that has no recorded fixture during a hermetic run
- **THEN** the journey fails and names the unrecorded URL

#### Scenario: Hermetic run needs no secret
- **WHEN** the hermetic end-to-end level runs without `PUBLIC_TMDB_API_KEY` or any GitHub token in the environment
- **THEN** every journey runs against a build that uses a fixture-shaped key and recorded TMDB answers

### Requirement: Recorded fixtures come from the real services and hold no secrets
End-to-end fixtures SHALL be recorded from the real TMDB, IMDb transport, and GitHub responses by a repository command run in a container. They SHALL be stored with their source URL and recording date. They MUST NOT contain an API key, token, or credential query parameter.

#### Scenario: Fixtures are key-free
- **WHEN** the secret guard scans the recorded end-to-end fixtures
- **THEN** no TMDB key, `api_key` parameter, GitHub token, or authorization header is present

#### Scenario: Owner Gist is recorded at a pinned revision
- **WHEN** the fixture set is inspected
- **THEN** it contains Gist `f14aba6d67faf726ac12a5936ccd14a3` at revision `9dee70d`, with two IMDb links, one TMDB TV link, one TMDB movie link, and the invalid lines `0`, `null`, and `https://www.google.com`

### Requirement: End-to-end runs in four engines inside Docker
The hermetic end-to-end level SHALL run every journey in Chromium, Firefox, and WebKit from the pinned Playwright image, and in Chromium 79 from the derived legacy image. Each engine SHALL report its own result. The host SHALL need only Docker.

#### Scenario: Each engine runs the full journey set
- **WHEN** the end-to-end Compose services run
- **THEN** the full journey set runs in Chromium, Firefox, WebKit, and Chromium 79, and each engine reports its pass or fail status separately

#### Scenario: Legacy engine is really Chromium 79
- **WHEN** a legacy-engine journey starts
- **THEN** the browser reports a `Chrome/79.` user agent before any journey step runs

#### Scenario: Remote-only TV session in Chromium 79
- **WHEN** the TV remote journey runs in Chromium 79 using only arrow keyCodes 37-40, Enter 13, and Back 461
- **THEN** the visitor sets the voter count, adds a movie by title search, votes, reveals the winner, and closes every dialog with focus returned

### Requirement: Family movie night is proven as one flow
An end-to-end journey SHALL complete a full movie night in one session. It SHALL set the voter count, add movies by title search, TMDB link, IMDb link, and the owner Gist, allocate every vote, and reveal the winner. It SHALL then clear the board and start a second night with the same voter count.

#### Scenario: A complete night ends with a winner
- **WHEN** the family-night journey allocates the full budget across the added movies and activates Show winner
- **THEN** the winner modal names the movie with the most votes, ties resolve by order added, and percentages match the allocation

#### Scenario: The next night starts clean
- **WHEN** the visitor confirms Clear all after the reveal and reloads the page
- **THEN** the board is empty, no votes remain, the voter count is unchanged, and the first-visit seed does not return

### Requirement: Owner Gist import is proven with its real content
Importing the owner Gist SHALL add every IMDb and TMDB link that resolves to an IMDb id, in file order. Non-link lines and titles without an IMDb id SHALL be counted as invalid. The summary SHALL report added, duplicate, invalid, and skipped counts. With the three seed movies present, every resolvable link SHALL fit within the 9-movie limit.

#### Scenario: Owner Gist import with seed movies
- **WHEN** a first-visit board with the three seed movies imports Gist `f14aba6d67faf726ac12a5936ccd14a3` at revision `9dee70d`
- **THEN** every one of its four links whose recorded title has an IMDb id is added after the seed in file order
- **AND** the summary counts the three non-link lines, plus each recorded title without an IMDb id, as invalid

#### Scenario: Malformed Gist reference is rejected
- **WHEN** a visitor enters `https://gist.github.com/leandjb/f14aba6d67faf726ac12a5936ccd14a30`, which has 33 hexadecimal characters
- **THEN** no GitHub request is sent, the board is unchanged, and the visitor sees "That doesn't look like a gist URL or ID."

### Requirement: Blocked storage still allows a movie night
When `localStorage` is unavailable, the site SHALL still let a visitor add movies, set the voter count, vote, and reveal the winner for the current page session. It SHALL NOT raise a page error.

#### Scenario: Private browsing session
- **WHEN** every `localStorage` access throws and a visitor completes a movie night
- **THEN** the winner is revealed, no page error occurs, and a reload starts without the previous session's state

### Requirement: Phone sessions are proven in portrait with touch
An end-to-end journey SHALL complete a movie night with touch input on a phone-sized portrait viewport in WebKit and Chromium: add a movie, flip a card to Details and back, vote, and reveal the winner. A phone-sized landscape viewport SHALL show the upright instruction.

#### Scenario: Phone in portrait
- **WHEN** a touch-enabled 390 by 844 viewport adds a movie, flips a card, votes, and reveals the winner by tapping
- **THEN** every step succeeds and the winner modal is shown

#### Scenario: Phone in landscape
- **WHEN** the board opens in a touch-enabled 844 by 390 viewport
- **THEN** the upright instruction is visible and no board action is reachable

### Requirement: Live smoke checks the published site without blocking
A live smoke level SHALL run against `https://leandjb.github.io/movies-selector/` and the real services, in the four engines. It SHALL run after each successful deployment and once a day. A failure SHALL be reported as a failed job and SHALL NOT block or roll back a deployment.

#### Scenario: Post-deploy smoke runs
- **WHEN** a deployment to GitHub Pages succeeds
- **THEN** the live smoke workflow starts against the published URL

#### Scenario: Live smoke failure only reports
- **WHEN** a live smoke journey fails because a real service is unavailable
- **THEN** the live smoke job fails with the failing journey and engine, and no deployment job is affected

#### Scenario: Live Gist expectations follow current content
- **WHEN** the live smoke imports the owner Gist
- **THEN** the expected added and invalid counts are derived at run time from the Gist's current file using the site's own link rules

### Requirement: Live smoke covers the core journeys
The live smoke SHALL cover:
- first visit with real seed metadata;
- adding one title by search, one by TMDB link, and one by IMDb link;
- importing the owner Gist;
- voting and revealing the winner.

It SHALL use a fresh browser context per journey and stay within public, unauthenticated rate limits.

#### Scenario: Core journeys pass live
- **WHEN** the live smoke runs while TMDB, cors.dev, and GitHub are available
- **THEN** each core journey passes in each engine

#### Scenario: Request volume stays bounded
- **WHEN** a full live smoke run completes
- **THEN** it has sent no more than 20 GitHub API requests in total across all engines
