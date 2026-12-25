# static-deployment Specification

## Purpose

Defines how the site is built and published to GitHub Pages at no cost, including its base path, secret handling, and the attribution required by its data providers.

## Requirements

### Requirement: Site deploys to GitHub Pages automatically
A push to the `main` branch SHALL build the site and publish it to GitHub Pages at `https://leandjb.github.io/movies-selector/` through GitHub Actions, using only free GitHub features. Publishing MUST NOT happen unless the full automated test suite passes in the same workflow run.

#### Scenario: Green push deploys
- **WHEN** a commit is pushed to `main` and every test level passes
- **THEN** the workflow builds the site and deploys it to GitHub Pages

#### Scenario: Red push does not deploy
- **WHEN** a commit is pushed to `main` and any test fails
- **THEN** the deploy job does not run and the published site is unchanged

### Requirement: Built site works under the repository base path
Every page, asset, and internal link in the built site SHALL resolve under the `/movies-selector/` base path. Internal URLs MUST NOT point to the domain root.

#### Scenario: Internal links stay under the base
- **WHEN** the built HTML is scanned for internal `href` and `src` values
- **THEN** every internal URL starts with `/movies-selector/` or is relative

#### Scenario: Details page resolves under the base
- **WHEN** the built site is served under `/movies-selector/` and `movie/?id=tt0111161` is requested
- **THEN** the details page responds with status 200

### Requirement: TMDB key is supplied from a secret
The TMDB key SHALL be supplied to the build through an environment variable, populated from a GitHub Actions repository secret in CI and from an untracked `.env` file locally. The key MUST NOT appear in any tracked file. The repository SHALL track an `.env.example` with an empty value.

#### Scenario: No key in tracked files
- **WHEN** the automated suite scans the tracked files
- **THEN** no file other than `.env.example` assigns the TMDB key variable, and `.env.example` assigns it an empty value

### Requirement: Data providers are attributed
Every page SHALL display the TMDB logo and the notice "This product uses the TMDB API but is not endorsed or certified by TMDB", and SHALL credit IMDb as the fallback data source.

#### Scenario: Attribution is present
- **WHEN** the board page and the details page are rendered
- **THEN** each shows the TMDB logo, the exact TMDB notice, and an IMDb credit
