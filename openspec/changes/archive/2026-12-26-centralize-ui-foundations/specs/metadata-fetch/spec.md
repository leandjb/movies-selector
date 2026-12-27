# Spec Delta

## ADDED Requirements

### Requirement: Metadata response bodies stay within a byte ceiling
TMDB and IMDb fallback responses SHALL be read through a bounded response reader that aborts before the configured response ceiling is exceeded. No partial or oversized body SHALL reach JSON parsing, normalization, caching, storage, or rendering.

#### Scenario: Oversized metadata body is rejected
- **WHEN** an allowlisted metadata response exceeds its configured byte ceiling
- **THEN** the application reports a bounded source failure and does not hydrate the movie from that response

#### Scenario: Bounded response still uses fallback
- **WHEN** TMDB metadata is rejected for size while the IMDb fallback is available
- **THEN** the request queue continues to the IMDb fallback within the existing per-movie request budget

#### Scenario: Content-Length exceeds the ceiling
- **WHEN** a response declares a content length above the ceiling
- **THEN** the application aborts before fully reading the body

### Requirement: New metadata endpoints reuse bounded transport
Search, external-id, region, provider, and details endpoints introduced by later changes SHALL use the same timeout, retry, size, cancellation, and allowlist policy as existing metadata requests.

#### Scenario: New TMDB endpoint times out
- **WHEN** a search or provider request exceeds the common timeout
- **THEN** it fails explicitly and stale work does not update the UI

#### Scenario: New endpoint attempts are bounded
- **WHEN** a later TMDB endpoint returns rate-limit responses
- **THEN** it follows the common retry and request budget rather than creating an independent retry loop
