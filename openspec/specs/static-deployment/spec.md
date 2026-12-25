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

### Requirement: Static metadata requests use a fixed CORS-compatible allowlist
The deployed static site SHALL make TMDB metadata requests directly and SHALL make IMDb metadata requests through the fixed `proxy.cors.dev` transport. The production bundle MUST NOT attempt to read the direct IMDb suggestion response from a Pages origin, MUST NOT expose an application-owned proxy route, and MUST NOT contain a user-configurable upstream transport URL.

#### Scenario: Generated bundle contains the approved sources
- **WHEN** the automated suite inspects the generated production JavaScript
- **THEN** it finds the TMDB API origin and the fixed CORS transport origin, and it does not find a direct browser fetch of the IMDb suggestion origin

#### Scenario: Static hosting remains backend-free
- **WHEN** the site is deployed to GitHub Pages
- **THEN** metadata fetching runs in the browser through the approved external origins and no application backend or serverless route is required

#### Scenario: Upstream host cannot be changed by input
- **WHEN** the automated suite inspects requests produced from valid and invalid title links
- **THEN** every IMDb transport request names only the fixed IMDb suggestion upstream and does not use visitor input as a URL host

### Requirement: CORS transport dependency is disclosed
Every page SHALL credit IMDb as the fallback metadata source and SHALL disclose `cors.dev` as the CORS transport used for that fallback. The disclosure MUST identify that `cors.dev` transports the IMDb response and MUST NOT imply that it owns or certifies the movie metadata.

#### Scenario: Board and details pages disclose the transport
- **WHEN** the board page or details page is rendered
- **THEN** its provider credits include IMDb as the metadata source and `cors.dev` as the cross-origin transport

#### Scenario: Disclosure does not claim provider ownership
- **WHEN** the automated accessibility and integration suite reads the provider credits
- **THEN** no credit states that `cors.dev` supplies or certifies IMDb metadata
