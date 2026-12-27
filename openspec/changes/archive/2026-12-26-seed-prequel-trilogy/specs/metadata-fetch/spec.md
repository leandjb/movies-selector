# Spec Delta

## ADDED Requirements

### Requirement: Seed hydration uses the global request coordinator
The three seed cards SHALL be hydrated through the same global coordinator, timeout, retry, deduplication, fallback, and stale-result rules used for user-added cards. The seed SHALL not bypass the concurrency or per-movie request budget.

#### Scenario: Three seed requests enter the coordinator
- **WHEN** a fresh visit enqueues Episode I, II, and III
- **THEN** all three requests follow the global maximum and bounded pacing without duplicate calls

#### Scenario: TMDB succeeds for a seeded card
- **WHEN** TMDB resolves one of the pinned IMDb identities
- **THEN** the card is hydrated from TMDB with its TMDB id and movie media type

#### Scenario: TMDB fails for a seeded card
- **WHEN** TMDB fails or has no match
- **THEN** the same card uses the existing IMDb fallback without affecting its two siblings
