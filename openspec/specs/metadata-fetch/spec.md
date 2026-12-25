# metadata-fetch Specification

## Purpose

Defines how the page fetches IMDb metadata for board movies: a hydration pipeline that keeps bulk imports fast without tripping proxy rate limits, through bounded concurrency, proxy round-robin, request deduplication, caching, and respectful retry behavior.

## Requirements

### Requirement: Details requests run through a bounded-concurrency queue
The page SHALL fetch movie details through one queue that keeps at most a small fixed number (greater than one) of requests in flight and paces each start with a short delay, for every movie awaiting details, including reload retries and background enrichment. The page SHALL call TMDB directly and MAY call one allowlisted cross-origin transport for the IMDb fallback. The IMDb transport MUST be fixed by the application, MUST omit browser credentials, and MUST NOT accept a user-controlled upstream URL.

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

### Requirement: Duplicate metadata requests are deduplicated and cached
The pipeline SHALL deduplicate concurrent fetches for the same movie ID so only one network request runs for that ID, and SHALL serve repeat requests for the same movie ID from a per-session cache instead of refetching, while the cached value remains valid within the page session.

#### Scenario: Concurrent fetches for the same movie share one request
- **WHEN** two fetches for the same movie ID start before either completes
- **THEN** only one network request is issued and both callers receive the same result

#### Scenario: A re-added movie is served from cache
- **WHEN** a movie that was already hydrated in this session is removed and added again
- **THEN** its details are served from the session cache without a new network request

### Requirement: Rate-limited requests are retried within a fixed budget
On an HTTP 429, the pipeline SHALL wait for the `Retry-After` delay when present (capped at a fixed ceiling), or else a bounded exponential backoff with jitter, and SHALL retry that source a bounded number of times before moving to the next source. Other error statuses SHALL NOT be retried. Requests per movie SHALL stay within a small fixed bound however many sources fail.

#### Scenario: Retry-After delays the retry
- **WHEN** TMDB answers a details request with 429 and a `Retry-After` delay
- **THEN** the retry waits at least that delay, up to the fixed ceiling, before repeating the request

#### Scenario: Missing Retry-After falls back to backoff
- **WHEN** a rate-limit response carries no `Retry-After` delay
- **THEN** the retry waits a bounded, increasing backoff delay before repeating

#### Scenario: Bounded retries end in placeholders
- **WHEN** every attempt for a movie fails even after retries
- **THEN** the card remains with placeholder dashes for the missing values and the queue moves on to the next movie

#### Scenario: Retry amplification is bounded
- **WHEN** every source for a movie keeps failing
- **THEN** the total requests issued for that movie never exceed the fixed bound

### Requirement: Details resolve from TMDB first
The pipeline SHALL resolve each IMDb title id through TMDB's external-id lookup first, accepting both movie and TV results, and SHALL take the title, release year (first air year for TV), poster, and score from the TMDB result. A TMDB response with no matching result, a non-success status after retries, a network error, or a timeout SHALL count as a TMDB failure.

#### Scenario: TMDB match hydrates the card in one request
- **WHEN** TMDB returns a movie result for the IMDb id
- **THEN** the card hydrates with TMDB's title, year, poster, and score, and no IMDb request is made for that movie

#### Scenario: TV titles resolve through TMDB
- **WHEN** TMDB returns a TV result and no movie result for the IMDb id
- **THEN** the card hydrates with the series name, first air year, poster, and score

#### Scenario: Empty TMDB result is a failure
- **WHEN** TMDB returns no movie and no TV result for the IMDb id
- **THEN** the pipeline treats TMDB as failed for that movie and moves to the fallback source

### Requirement: IMDb is the direct fallback source
After a TMDB failure, the pipeline SHALL fetch IMDb's suggestion endpoint through a CORS-readable transport and SHALL hydrate the card with its title, year, and poster, with no score. The transport response MUST be handled as a failure when it lacks a usable payload, returns a non-success status, is not readable by the browser, times out, or violates the expected normalized shape. If both sources fail, the card SHALL keep placeholder dashes and MUST NOT display fabricated data.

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

### Requirement: Scores are normalized
A TMDB score SHALL be displayed on a 0-10 scale rounded to one decimal place. A score from a result with zero votes SHALL be treated as absent.

#### Scenario: Score is rounded
- **WHEN** TMDB reports a vote average of 8.712 with a non-zero vote count
- **THEN** the card displays the score as 8.7

#### Scenario: Unrated title shows no score
- **WHEN** TMDB reports a vote count of zero
- **THEN** the card shows no score badge

### Requirement: Missing TMDB configuration degrades to IMDb
When the site is built without a TMDB key, the pipeline SHALL skip TMDB entirely and SHALL resolve details only through the CORS-readable IMDb fallback, without issuing a TMDB request.

#### Scenario: Keyless build uses IMDb only
- **WHEN** the site is built with no TMDB key and a movie is added
- **THEN** no TMDB request is made and the card hydrates from IMDb through the fixed CORS transport

#### Scenario: Keyless transport failure leaves placeholders
- **WHEN** the site is keyless and the CORS-readable IMDb fallback fails
- **THEN** the card remains with placeholders and the application does not fall back to a direct IMDb request
