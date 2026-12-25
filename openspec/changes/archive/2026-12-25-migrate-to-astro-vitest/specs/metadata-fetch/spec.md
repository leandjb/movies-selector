# Spec Delta

## REMOVED Requirements

### Requirement: Metadata fetching uses a bounded-concurrency queue
**Reason**: Its proxy round-robin and proxy-bypass scenarios describe the removed CORS-proxy chain.
**Migration**: Replaced by the ADDED requirement "Details requests run through a bounded-concurrency queue", which keeps the concurrency, pacing, and reload-retry behavior and forbids proxies.

### Requirement: Rate-limit responses are respected and retried gently
**Reason**: Its proxy-gateway scenario and "advance to the next proxy" rule describe the removed CORS-proxy chain.
**Migration**: Replaced by the ADDED requirement "Rate-limited requests are retried within a fixed budget", which keeps `Retry-After`, backoff, bounded retries, and the per-movie request bound across the TMDB and IMDb sources.

### Requirement: Fetching starts with a direct suggestion request before any proxy fallback
**Reason**: IMDb's unofficial suggestion endpoint and the keyless CORS proxies throttle after about 30 requests and provide no score. TMDB, through the owner's developer key, becomes the primary source, and the proxies are removed entirely.
**Migration**: Replaced by the ADDED requirements "Details resolve from TMDB first" and "IMDb is the direct fallback source". The IMDb suggestion endpoint is still used, directly and only as a fallback.

## ADDED Requirements

### Requirement: Details requests run through a bounded-concurrency queue
The page SHALL fetch movie details through one queue that keeps at most a small fixed number (greater than one) of requests in flight and paces each start with a short delay, for every movie awaiting details, including reload retries and background enrichment. The page MUST NOT route any details request through a third-party CORS proxy.

#### Scenario: Bulk import fills the concurrency window
- **WHEN** a gist import adds several movies at once
- **THEN** their details are fetched with more than one request in flight, up to the queue's fixed bound, and never more than that bound

#### Scenario: No proxy is ever contacted
- **WHEN** details are fetched for any movie, whether the sources succeed or fail
- **THEN** every request targets TMDB or IMDb directly and no request targets a CORS proxy host

#### Scenario: Reload retry uses the queue
- **WHEN** the page loads with movies whose details never loaded
- **THEN** their retries are fetched through the same bounded-concurrency queue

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
After a TMDB failure, the pipeline SHALL fetch IMDb's suggestion endpoint directly from the browser and SHALL hydrate the card with its title, year, and poster, with no score. A response that yields no usable fields SHALL count as a failure. If both sources fail, the card SHALL keep placeholder dashes and MUST NOT display fabricated data.

#### Scenario: IMDb fallback hydrates without a score
- **WHEN** TMDB fails and the IMDb suggestion endpoint returns usable fields
- **THEN** the card shows the IMDb title, year, and poster, and shows no score badge

#### Scenario: Both sources fail
- **WHEN** TMDB and IMDb both fail for a movie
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
When the site is built without a TMDB key, the pipeline SHALL skip TMDB entirely and resolve details from IMDb only, without issuing a TMDB request.

#### Scenario: Keyless build uses IMDb only
- **WHEN** the site is built with no TMDB key and a movie is added
- **THEN** no TMDB request is made and the card hydrates from IMDb
