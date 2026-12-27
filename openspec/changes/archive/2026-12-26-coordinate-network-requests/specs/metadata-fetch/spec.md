# Spec Delta

## ADDED Requirements

### Requirement: Network work shares one global concurrency budget
All browser network work for metadata, title search, full Details, regions, providers, imports, and direct title resolution SHALL use one coordinator that permits no more than the configured maximum concurrent requests.

#### Scenario: Mixed requests reach the ceiling
- **WHEN** board hydration, title search, Details, and provider work are queued together
- **THEN** no more than the configured global maximum reaches the network at once and remaining work waits

#### Scenario: A slot becomes available
- **WHEN** one active request completes, fails, or is canceled
- **THEN** the coordinator starts the next eligible request without exceeding the ceiling

### Requirement: User-driven work has priority without starvation
Foreground work caused by search, card selection, tab changes, or country changes SHALL be eligible before unrelated background work, while long-waiting background jobs MUST still progress.

#### Scenario: A new user action arrives
- **WHEN** a background hydration queue is busy and the visitor opens Details or searches
- **THEN** the coordinator prioritizes the new foreground work without creating an unbounded queue

#### Scenario: Foreground work is continuous
- **WHEN** repeated user actions keep foreground work queued
- **THEN** eligible background hydration still receives bounded opportunities to run

### Requirement: Superseded requests cannot update the UI
A search, selected movie, active tab, country, or Details request that becomes obsolete SHALL be canceled when possible and SHALL be invalidated in all cases. A stale response MUST NOT update controls, storage, or rendered data.

#### Scenario: A movie changes while Details is loading
- **WHEN** the visitor selects movie B before movie A details finish
- **THEN** A's response is aborted or ignored and only B can update the panel

#### Scenario: A query changes while search is loading
- **WHEN** the visitor starts a second query before the first completes
- **THEN** only the second query's result may enter the results view

### Requirement: Equivalent work is deduplicated and bounded
Requests with the same logical source, identity, endpoint, and relevant country SHALL share in-flight work and MAY reuse successful session cache entries. Failures, partial bodies, and oversized responses MUST NOT be cached.

#### Scenario: The same movie is requested twice
- **WHEN** two consumers request the same metadata while it is in flight
- **THEN** one network operation serves both consumers

#### Scenario: A request fails
- **WHEN** a deduplicated request fails or returns an invalid body
- **THEN** the coordinator removes the in-flight entry and a later explicit retry MAY issue a new bounded request
