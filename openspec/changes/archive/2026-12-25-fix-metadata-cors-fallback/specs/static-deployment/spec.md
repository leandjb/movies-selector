# Spec Delta

## ADDED Requirements

### Requirement: Static metadata requests use a fixed CORS-compatible allowlist
The deployed static site SHALL make TMDB metadata requests directly and SHALL make
IMDb metadata requests through the fixed `proxy.cors.dev` transport. The production
bundle MUST NOT attempt to read the direct IMDb suggestion response from a Pages
origin, MUST NOT expose an application-owned proxy route, and MUST NOT contain a
user-configurable upstream transport URL.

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
Every page SHALL credit IMDb as the fallback metadata source and SHALL disclose
`cors.dev` as the CORS transport used for that fallback. The disclosure MUST identify
that `cors.dev` transports the IMDb response and MUST NOT imply that it owns or
certifies the movie metadata.

#### Scenario: Board and details pages disclose the transport
- **WHEN** the board page or details page is rendered
- **THEN** its provider credits include IMDb as the metadata source and `cors.dev` as the cross-origin transport

#### Scenario: Disclosure does not claim provider ownership
- **WHEN** the automated accessibility and integration suite reads the provider credits
- **THEN** no credit states that `cors.dev` supplies or certifies IMDb metadata
