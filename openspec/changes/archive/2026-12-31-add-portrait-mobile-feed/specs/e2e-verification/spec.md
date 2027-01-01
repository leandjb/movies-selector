# Spec Delta

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Phone sessions are proven in landscape with touch
**Reason**: Phones now use the portrait feed. Landscape phone viewports show the upright instruction instead of the board.
**Migration**: Use "Phone sessions are proven in portrait with touch".

## ADDED Requirements

### Requirement: Phone sessions are proven in portrait with touch
An end-to-end journey SHALL complete a movie night with touch input on a phone-sized portrait viewport in WebKit and Chromium: add a movie, flip a card to Details and back, vote, and reveal the winner. A phone-sized landscape viewport SHALL show the upright instruction.

#### Scenario: Phone in portrait
- **WHEN** a touch-enabled 390 by 844 viewport adds a movie, flips a card, votes, and reveals the winner by tapping
- **THEN** every step succeeds and the winner modal is shown

#### Scenario: Phone in landscape
- **WHEN** the board opens in a touch-enabled 844 by 390 viewport
- **THEN** the upright instruction is visible and no board action is reachable
