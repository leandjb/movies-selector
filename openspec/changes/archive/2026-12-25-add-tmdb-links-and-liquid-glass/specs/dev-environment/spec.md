# Spec Delta

## ADDED Requirements

### Requirement: Dev service receives the TMDB key explicitly
The `dev` service SHALL pass `PUBLIC_TMDB_API_KEY` to the dev server from the untracked `.env` file or, when the file is absent, from the host shell environment. The `preview` and `test` services MUST NOT receive the variable, so their images and runs stay keyless.

#### Scenario: Dev reads the key from the environment
- **WHEN** the resolved Compose configuration of `dev` is inspected with the variable set in the host environment
- **THEN** the `dev` service lists `PUBLIC_TMDB_API_KEY` with that value

#### Scenario: Preview and test stay keyless
- **WHEN** the resolved Compose configuration is inspected with the variable set in the host environment
- **THEN** neither `preview` nor `test` lists `PUBLIC_TMDB_API_KEY`, and no build argument carries it

#### Scenario: Dev serves a TMDB-enabled build
- **WHEN** the `dev` service starts with a valid v3-shaped key in the environment
- **THEN** the page it serves is bundled with TMDB enabled
