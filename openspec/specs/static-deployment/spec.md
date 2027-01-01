# static-deployment Specification

## Purpose

Defines how the site is built and published to GitHub Pages at no cost, including its base path, secret handling, and the attribution required by its data providers.

## Requirements

### Requirement: Site deploys to GitHub Pages automatically
A push to `main` SHALL build the site and publish it to `https://leandjb.github.io/movies-selector/` through GitHub Actions, using only free GitHub features. Publishing MUST NOT happen unless the full automated suite passes in the same run. That suite includes the hermetic end-to-end level in Chromium, Firefox, WebKit, and Chromium 79. The post-deploy live smoke SHALL NOT gate or roll back publishing.

#### Scenario: Green push deploys
- **WHEN** a commit is pushed to `main` and every test level passes
- **THEN** the workflow builds the site and deploys it to GitHub Pages

#### Scenario: Red push does not deploy
- **WHEN** a commit is pushed to `main` and any test fails
- **THEN** the deploy job does not run and the published site is unchanged

#### Scenario: An engine failure blocks deployment
- **WHEN** a commit is pushed to `main` and the hermetic end-to-end level fails in any one of Chromium, Firefox, WebKit, or Chromium 79
- **THEN** the build and deploy jobs do not run

#### Scenario: Live smoke does not gate deployment
- **WHEN** the post-deploy live smoke fails after a successful deployment
- **THEN** the published site stays deployed and the failure is reported only by the live smoke workflow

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

### Requirement: Watch-provider data does not add a backend or IP service
The static site SHALL obtain supported regions and watch providers through the existing TMDB browser client and SHALL NOT call an IP geolocation service or require a server route for country selection.

#### Scenario: Country is selected without IP lookup
- **WHEN** a visitor opens provider availability
- **THEN** the site uses saved locale/TMDB-region data and issues no request to an IP geolocation host

#### Scenario: Static hosting remains sufficient
- **WHEN** the site is deployed on GitHub Pages
- **THEN** country, provider, and Details behavior requires only the configured browser-side TMDB client and static assets

### Requirement: Provider source is disclosed
Every Details surface that presents watch-provider availability SHALL disclose the current provider-data source and any attribution required by that source, without claiming ownership or guaranteeing current availability. Only the TMDB and JustWatch attribution marks MAY be displayed; provider logos MUST NOT be fetched or displayed.

#### Scenario: Providers are shown
- **WHEN** the Details panel renders one or more provider chips
- **THEN** the attribution plate accompanies the Watch section

#### Scenario: Provider logos are not used
- **WHEN** the application renders provider results that include logo paths
- **THEN** no provider logo asset is fetched or displayed and only the two attribution marks appear

### Requirement: Keyless builds degrade honestly
A build without a valid TMDB key SHALL not make provider, region, or IP requests. It SHALL preserve the Details route and available fallback content while explaining that watch availability is unavailable.

#### Scenario: Keyless Watch tab
- **WHEN** Watch is opened in a keyless build
- **THEN** no region/provider request is issued and an availability-unavailable state is shown with a TMDB link

### Requirement: Legacy Details paths redirect into the board
The static site SHALL retain `/movie/` as a compatibility entry point. A valid IMDb or TMDB reference SHALL redirect to a board URL that requests the side panel without rendering a separate interactive Details page.

#### Scenario: IMDb compatibility path
- **WHEN** `/movie/?id=tt0113277` is requested on the deployed static site
- **THEN** it redirects under the configured base path to the board and opens Details for that id

#### Scenario: TMDB compatibility path
- **WHEN** `/movie/?tmdb=movie-949` is requested in a keyed build
- **THEN** the compatibility path resolves the title and opens the same board side panel

#### Scenario: Keyless TMDB compatibility path
- **WHEN** `/movie/?tmdb=movie-949` is requested in a keyless build
- **THEN** the board shows a plain-English explanation that a TMDB title needs a key and does not send a TMDB request

### Requirement: Redirect pages have no duplicate UI
Compatibility pages SHALL contain no second navigation shell, Details form, footer, or data-fetching view. Their only visible fallback MAY be a short static link to the board when redirect scripting is unavailable.

#### Scenario: Redirect markup is inspected
- **WHEN** the built `/movie/` output is audited
- **THEN** it contains no independent Details UI and all primary paths begin with the configured base path
