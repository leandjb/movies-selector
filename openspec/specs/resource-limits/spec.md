# resource-limits Specification

## Purpose
Defines bounded input, storage, response, rendering, and asynchronous-work behavior so untrusted or malformed data cannot exhaust browser memory, DOM capacity, or network resources.

## Requirements

### Requirement: Inputs are bounded before parsing
The application SHALL reject or truncate input according to a central policy before validation, splitting, regular-expression processing, JSON parsing, or result expansion. A rejected input SHALL leave application state unchanged and SHALL produce an explicit bounded error message.

#### Scenario: Oversized search query is rejected
- **WHEN** a title-search query exceeds the configured character limit
- **THEN** the search MUST NOT start and the visitor receives an error identifying the limit

#### Scenario: Oversized Gist text is rejected
- **WHEN** fetched Gist content exceeds the configured byte limit
- **THEN** the content MUST NOT be parsed or imported and the board remains unchanged

#### Scenario: Oversized direct input is rejected
- **WHEN** a pasted link field exceeds its character limit
- **THEN** no parsing or network request SHALL occur and the field reports the limit

### Requirement: Restored state is bounded before use
The application SHALL validate and cap restored board, vote, Gist username, and country data before it reaches controllers or the DOM. Invalid or excess entries SHALL be discarded or migrated according to documented compatibility rules.

#### Scenario: Oversized stored board is restored safely
- **WHEN** stored board data contains more entries than the board limit
- **THEN** only the bounded valid entries are restored and excess entries are not rendered or hydrated

#### Scenario: Oversized stored vote map is restored safely
- **WHEN** stored vote data contains more movie keys or a vote count outside the allowed range
- **THEN** only valid board references and bounded integer values are retained

#### Scenario: Invalid country state is ignored
- **WHEN** stored country data is malformed, not a two-letter region code, or not supported
- **THEN** the application uses its locale/default resolution path instead

### Requirement: Remote response bodies are bounded
The application SHALL enforce a byte ceiling while reading remote JSON or text responses and SHALL abort a response that can exceed the ceiling. A body-limit failure SHALL be reported as a source failure and SHALL NOT be parsed, cached, or rendered.

#### Scenario: JSON response exceeds its ceiling
- **WHEN** a TMDB or other allowlisted JSON response exceeds its configured byte limit
- **THEN** the request is aborted and no object from the partial response reaches domain parsing or storage

#### Scenario: Gist response exceeds its ceiling
- **WHEN** a Gist text response exceeds 64 KiB
- **THEN** import stops before text parsing and the board remains unchanged

### Requirement: Result rendering is bounded
The application SHALL cap result arrays before creating DOM nodes, and paginated lists SHALL render only their current page. A response containing more results than a configured display or cache limit SHALL NOT create proportional DOM or memory growth.

#### Scenario: Gist results are paginated
- **WHEN** a username returns more importable Gists than one page limit
- **THEN** only the current page is rendered and the remaining bounded summaries stay outside the DOM

#### Scenario: Search results are capped
- **WHEN** TMDB returns more title matches than the result limit
- **THEN** no more than the configured maximum reaches the controller or result list

### Requirement: Asynchronous work is cancellable and bounded
Network work SHALL use finite timeouts, bounded retries, bounded concurrency, and cancellation of stale user-driven requests. Repeated input SHALL NOT create an unbounded queue or stale result race.

#### Scenario: Search input changes
- **WHEN** a new title search replaces an active request
- **THEN** the previous request is aborted or ignored and only the latest response may update the dialog

#### Scenario: Metadata workload is bounded
- **WHEN** multiple movies require hydration or enrichment
- **THEN** no more than the configured concurrent workers run and each movie remains within the request budget

### Requirement: Runtime limits are centrally discoverable
The application SHALL expose one authoritative limit policy consumed by storage, network, board, search, provider, Gist, and UI controllers. A module MUST NOT invent an unrelated duplicate limit for the same behavior.

#### Scenario: A limit changes
- **WHEN** an accepted limit is updated in the policy
- **THEN** validators, UI affordances, guards, and tests reference the updated value without parallel hard-coded behavior
