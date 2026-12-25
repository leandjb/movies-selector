# Spec Delta

## MODIFIED Requirements

### Requirement: Details requests run through a bounded-concurrency queue
The page SHALL fetch movie details through one queue that keeps at most a small fixed
number (greater than one) of requests in flight and paces each start with a short
delay, for every movie awaiting details, including reload retries and background
enrichment. The page SHALL call TMDB directly and MAY call one allowlisted
cross-origin transport for the IMDb fallback. The IMDb transport MUST be fixed by
the application, MUST omit browser credentials, and MUST NOT accept a user-controlled
upstream URL.

#### Scenario: Bulk import fills the concurrency window
- **WHEN** a gist import adds several movies at once
- **THEN** their details are fetched with more than one request in flight, up to the queue's fixed bound, and never more than that bound

#### Scenario: No proxy is ever contacted
- **WHEN** TMDB succeeds for a movie
- **THEN** no CORS transport or other proxy is contacted because TMDB remains the direct first source

#### Scenario: TMDB remains the direct first source
- **WHEN** details are fetched for any movie in a TMDB-enabled build
- **THEN** the first request targets the TMDB API directly and no transport for IMDb is contacted before TMDB fails

#### Scenario: IMDb uses the allowlisted CORS transport
- **WHEN** TMDB fails or the build is keyless and details are fetched for a movie
- **THEN** the IMDb request targets the application's fixed CORS-transport origin and the fixed IMDb suggestion upstream

#### Scenario: Arbitrary upstreams cannot be selected
- **WHEN** a visitor submits any IMDb or TMDB title link
- **THEN** the submitted value is used only as an encoded title identifier and cannot change the transport origin or upstream host

#### Scenario: Reload retry uses the queue
- **WHEN** the page loads with movies whose details never loaded
- **THEN** their retries are fetched through the same bounded-concurrency queue

### Requirement: IMDb is the direct fallback source
After a TMDB failure, the pipeline SHALL fetch IMDb's suggestion endpoint through a
CORS-readable transport and SHALL hydrate the card with its title, year, and poster,
with no score. The transport response MUST be handled as a failure when it lacks a
usable payload, returns a non-success status, is not readable by the browser, times
out, or violates the expected normalized shape. If both sources fail, the card SHALL
keep placeholder dashes and MUST NOT display fabricated data.

#### Scenario: IMDb fallback is readable from GitHub Pages
- **WHEN** TMDB fails and the fixed CORS transport returns usable IMDb suggestion data
- **THEN** the card hydrates from IMDb on the GitHub Pages origin without a browser CORS rejection

#### Scenario: IMDb fallback hydrates without a score
- **WHEN** TMDB fails and the IMDb suggestion endpoint returns usable fields through the CORS transport
- **THEN** the card shows the IMDb title, year, and poster, and shows no score badge

#### Scenario: Keyless build uses the readable fallback
- **WHEN** TMDB is disabled and the fixed CORS transport returns usable IMDb suggestion data
- **THEN** the pipeline makes no TMDB request and hydrates the card from IMDb

#### Scenario: Both sources fail
- **WHEN** TMDB and IMDb fallback transport attempts both fail for a movie
- **THEN** the card shows placeholder dashes and no invented title, year, poster, or score

### Requirement: Missing TMDB configuration degrades to IMDb
When the site is built without a TMDB key, the pipeline SHALL skip TMDB entirely and
SHALL resolve details only through the CORS-readable IMDb fallback, without issuing a
TMDB request.

#### Scenario: Keyless build uses IMDb only
- **WHEN** the site is built with no TMDB key and a movie is added
- **THEN** no TMDB request is made and the card hydrates from IMDb through the fixed CORS transport

#### Scenario: Keyless transport failure leaves placeholders
- **WHEN** the site is keyless and the CORS-readable IMDb fallback fails
- **THEN** the card remains with placeholders and the application does not fall back to a direct IMDb request
