# Design

## Context

The current board queue already bounds metadata hydration to three jobs and the resolver, search, region, and provider services each have timeout or cancellation behavior. They do not share one global concurrency window. See `proposal.md` and the `metadata-fetch` delta spec for the required user-visible and failure behavior.

## Goals / Non-Goals

**Goals:**

- Enforce one global network budget for every remote source.
- Prioritize explicit visitor actions while preventing background starvation.
- Deduplicate matching requests and preserve bounded session caching.
- Cancel and invalidate stale user-driven work.
- Preserve fixed-host, response-size, timeout, retry, and per-movie limits.

**Non-Goals:**

- Add a service worker, backend scheduler, Web Worker, or external dependency.
- Persist remote payloads across browser sessions.
- Remove source-specific error states or fallbacks.
- Create parallel limits in controllers.

## Decisions

### One injected coordinator

A strict-TypeScript request coordinator SHALL own the global queue, active slots, priority buckets, request keys, in-flight deduplication, and bounded cache. Services SHALL submit request records through it and receive an abort signal, rather than starting fetches directly.

The existing metadata queue SHALL be retained as a compatibility facade or replaced through focused tasks, but the coordinator SHALL become the only owner of the global concurrency value from `LimitPolicy`.

An alternative of independent scopes per service was rejected because it allows the board's three jobs plus search and provider requests to exceed the configured global budget.

### Priority and starvation policy

The coordinator SHALL use `interactive` and `background` priority buckets. A newly submitted interactive request SHALL run before waiting background jobs. A bounded aging rule SHALL promote the oldest waiting background job after a finite number of newer interactive launches.

Interactive priority applies to title search, full Details, selected-card refresh, and country/provider changes. Bulk hydration and enrichment remain background unless their card is currently selected.

### Cancellation and generation tokens

Each interactive surface SHALL own a generation key and SHALL pass it to the coordinator. Starting newer work for the same surface cancels the previous token when possible and invalidates it in all cases. A response SHALL be committed only when the token and selected identity still match.

Queue cancellation SHALL cover waiting jobs and shall use `AbortController` for running network requests. A coordinator cancellation SHALL not cancel an unrelated shared request consumer.

### Keys, cache, and payloads

Request keys SHALL include stable source and identity fields, such as endpoint family, IMDb id, TMDB media type/id, and selected country. Successful normalized values MAY be cached for the session under the central storage/DOM limits. Raw response bodies SHALL NOT enter the cache.

Failures, timeouts, partial bodies, and oversized responses SHALL remove their in-flight entries and SHALL NOT be cached. A later explicit retry MAY issue a new request.

### Central limits

Concurrency 3, timeout 10 seconds, one retry per source, maximum 4 requests per board movie, and the 512 KiB response ceiling SHALL remain in the one `LimitPolicy`. The coordinator SHALL not reinterpret or duplicate those values.

## Risks / Trade-offs

- **[Foreground starvation for bulk hydration]** -> Use bounded aging and reserve progress for the oldest background job.
- **[Shared requests canceled for one consumer]** -> Track consumers per request and abort only when no valid consumer remains.
- **[Queue delay increases after many requests]** -> Cap rendered collections and board size, deduplicate by key, and keep interactive requests higher priority.
- **[Retry doubles occupy slots]** -> A retry SHALL remain part of the same bounded coordinator attempt and SHALL not bypass the active ceiling.
- **[Legacy services bypass the coordinator]** -> Add repository-level tests that inventory network call sites used by the application.

## Migration Plan

1. Add failing coordinator unit tests with Arrange-Act-Assert for the global ceiling, deduplication, priority, aging, cancellation, stale tokens, timeout, retry, and cache behavior.
2. Add failing integration tests that overlap board hydration, search, Details, and provider requests and assert the observed peak.
3. Implement the coordinator and its injected dependency contracts.
4. Migrate board hydration and metadata resolution first while preserving existing queue behavior.
5. Migrate search, Details, region, and provider consumers one at a time.
6. Verify focused tests after each migration, then run unit, integration, a11y, type-check, build, detector, and strict OpenSpec validation.

Rollback SHALL restore the prior per-flow queues behind the same service interfaces; no storage migration is required because request coordination state is session-only.

## Open Questions

None. The exact priority aging threshold SHALL be expressed through the central policy during implementation as long as it preserves the stated starvation and ceiling behavior.
