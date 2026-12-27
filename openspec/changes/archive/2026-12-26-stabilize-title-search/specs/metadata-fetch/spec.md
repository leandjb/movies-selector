# Spec Delta

## ADDED Requirements

### Requirement: Search resolution obeys the global request coordinator
Search query and selected-title identity requests SHALL use the same global concurrency, timeout, retry, cancellation, and stale-result rules as board and Details requests.

#### Scenario: A new query supersedes an old query
- **WHEN** a second query starts before the first finishes
- **THEN** the first request is canceled or invalidated and cannot replace the second query's UI

#### Scenario: Multiple selections start
- **WHEN** repeated activation attempts target one result while it is resolving
- **THEN** equivalent in-flight work is deduplicated and the board is changed no more than once
