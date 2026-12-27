# Spec Delta

## ADDED Requirements

### Requirement: Provider refresh follows the selected title and country
Watch-provider work SHALL use the current title's media type and TMDB id plus the selected ISO country. A selection change SHALL enter the global request coordinator as interactive work with bounded retries, timeout, and cancellation.

#### Scenario: Spain starts an interactive refresh
- **WHEN** Spain is selected for a TMDB title
- **THEN** the provider flow submits interactive work using that title and `ES`
- **AND** stale work for a prior selection is invalidated

#### Scenario: Russia starts an interactive refresh
- **WHEN** Russia replaces Spain
- **THEN** the provider flow submits or derives current availability for the same title and `RU`
- **AND** an older Spain response cannot publish

### Requirement: Provider data is deduplicated by title and bounded by session policy
Repeated provider requests for the same title SHALL use an in-flight or session cache. The application MAY retain a bounded title-level normalized snapshot so another country can be derived without duplicating the same network endpoint request.

#### Scenario: Country changes reuse a current title snapshot
- **WHEN** the title endpoint has already returned a valid provider snapshot and the visitor changes country
- **THEN** availability for the new country is derived from the bounded snapshot
- **AND** no duplicate title endpoint request is required

#### Scenario: Repeated selection shares in-flight work
- **WHEN** the same current title and country are requested before the first request settles
- **THEN** one coordinated request serves the consumers
- **AND** each consumer retains its stale-response guard

### Requirement: Provider failure remains retryable
Provider failure SHALL preserve the active title and country key for Retry and SHALL not replace a failure with an empty provider result.

#### Scenario: Retry reuses the active country
- **WHEN** a Spain provider request fails and Retry is activated
- **THEN** Retry uses the same title and `ES`
- **AND** bounded retry, timeout, and cancellation policies remain applied
