# Design

## Context

The current source already uses bounded metadata concurrency, strict TypeScript, and pure domain functions, but limits are distributed across `storage.ts`, `board.ts`, `queue.ts`, `resolve.ts`, and Gist modules. Restored arrays and remote bodies are not uniformly size-bounded, and later UI controllers will need common cancellation, focus, and numeric-policy behavior. See `proposal.md` for the motivation.

## Goals / Non-Goals

**Goals:**

- Centralize accepted values and limits in one authoritative strict-TypeScript policy.
- Bound untrusted input and restored data before parsing or DOM creation.
- Bound remote bodies while reading them, not after the browser has materialized an unbounded object.
- Introduce reusable class-based controllers for stateful DOM and asynchronous UI lifecycles.
- Retain pure functions for deterministic domain transformations.
- Define the 1-16 vote budget migration and automated TDD proof.
- Update `AGENTS.md` and the design sources without copying token values into the contributor guide.

**Non-Goals:**

- Introducing a UI framework or backend.
- Replacing all pure domain functions with classes.
- Implementing the TV shell, title search, or watch providers in this change.
- Tracking individual voter identity.

## Decisions

### Central immutable limit policy

A `LimitPolicy` class SHALL expose validated, read-only values and typed guard methods. It MUST own these accepted defaults:

- `MAX_CARDS = 9`
- `MIN_VOTE_BUDGET = 1`
- `DEFAULT_VOTE_BUDGET = 4`
- `MAX_VOTE_BUDGET = 16`
- `MAX_VISIBLE_CARDS = 5`
- `MAX_SEARCH_QUERY_CHARS = 60`
- `MAX_SEARCH_RESULTS = 8`
- `MAX_GIST_PAGE_ROWS = 20`
- `MAX_GIST_CACHE_SUMMARIES = 100`
- `MAX_GIST_TEXT_BYTES = 65_536`
- `MAX_DIRECT_INPUT_CHARS = 2_048`
- `MAX_TITLE_REFS_PER_IMPORT = 100`
- `MAX_TMDB_RESPONSE_BYTES = 524_288`
- `MAX_PROVIDERS_PER_CATEGORY = 12`
- `MAX_COUNTRY_ROWS = 250`
- `MAX_TOASTS = 3`
- `MAX_CAST_MEMBERS = 10`
- `MAX_CONCURRENCY = 3`
- `REQUEST_TIMEOUT_MS = 10_000`
- `MAX_RETRIES_PER_SOURCE = 1`
- `MAX_REQUESTS_PER_MOVIE = 4`

Constants MAY be exported for simple pure-domain consumers, but each SHALL derive from the same policy instance. Numeric literals for the same concern MUST NOT be duplicated in controllers.

The alternative of per-module constants is faster to add initially but was rejected because later search, provider, and UI changes would diverge and regress independently.

### Stateful OOP controllers and pure domain modules

Stateful UI behavior SHALL use strict-TypeScript classes with constructor-injected document/window, storage, limits, and async dependencies. Expected foundations include:

- `BoundedBodyReader`: bounded streaming reads and structured errors.
- `CancelScope`: generation tokens and `AbortController` cancellation.
- `StorageNormalizer`: bounded, allowlisted restoration of board, votes, region, and remembered username.
- `DialogController`: lifecycle, focus trap, Escape/Back, and focus return.

Pure modules such as link extraction, score normalization, vote math, winner tally, and provider sorting SHALL remain functions because they are deterministic and do not own DOM lifecycles.

The alternative of converting every module to classes was rejected because it would add ceremony without improving testability or correctness.

### Input guards execute before expensive work

Every public input path SHALL call a guard before regex processing, newline splitting, JSON parsing, network scheduling, or DOM creation. Guards SHALL use UTF-8 byte length for network bodies and string length for text fields. A rejected value SHALL produce a typed `LimitError` with a stable code and safe user-facing message.

### Streaming response bounds

`BoundedBodyReader` SHALL inspect declared `Content-Length` and consume `Response.body` incrementally. It SHALL abort when the accumulated size can exceed the ceiling. `.json()` and `.text()` SHALL NOT be used for unbounded remote TMDB, IMDb, or Gist bodies.

The alternative of reading and then checking string length was rejected because the browser may already allocate the full payload.

### Restored state normalization

Storage restoration SHALL:

1. Parse the payload inside a fixed character/byte guard.
2. Require plain records and arrays at expected boundaries.
3. Drop unknown fields and invalid values.
4. Keep at most nine board entries and one vote entry per retained movie.
5. Validate IDs, integer counts, source values, ISO region shape, and bounded strings.
6. Trim aggregate votes to the migrated budget.

Storage failures SHALL continue to degrade to session-only behavior without blocking the page.

### Vote-budget migration

The migration SHALL interpret a valid legacy integer from 17 through 99 as the value 16, trim excess votes, save the migrated state, and emit one visible notice during that page session. Values below 1 or malformed values SHALL migrate to the new default 4. Compatible values from 1 through 16 SHALL remain unchanged.

The application SHALL NOT persist a participant identity or claim that it can enforce one vote per person. The one-vote rule remains a conceptual social rule represented by the total budget.

The alternative of grandfathering values above 16 was rejected because the UI, progress indicator, and maximum would disagree. Resetting every legacy value to 4 was rejected because it would discard more user intent than necessary.

### Documentation and design source alignment

`AGENTS.md` SHALL name the centralized architecture and tests but SHALL link to `PRODUCT.md`, `DESIGN.md`, and `.impeccable/design.json` for tokens and visual recipes. All normative text SHALL be English and SHALL use RFC 2119 keywords correctly. `PRODUCT.md`, `DESIGN.md`, and the machine-readable design system SHALL be updated together when visual/component semantics change.

## Risks / Trade-offs

- **[Legacy migration removes allocations]** -> Preview and announce the new cap, preserve valid movie votes, and trim deterministically from largest allocations.
- **[A single policy becomes overbroad]** -> Keep only cross-module bounds and lifecycle policies there; feature-specific parsing remains in its domain module.
- **[Streaming readers fail on tests or old browser implementations]** -> Use injected readers and existing test doubles, preserve a bounded opaque fallback for unsupported streaming where the full body is still preflighted by length.
- **[OOP controller scope grows]** -> Limit classes to stateful lifecycles and keep pure parsing, normalization, and tally logic functional.

## Migration Plan

1. Add failing boundary, oversized-response, stale-request, and storage tests.
2. Add the limit policy, typed errors, bounded reader, cancellation scope, and storage normalizer.
3. Migrate current metadata, Gist, queue, storage, and vote consumers one module at a time.
4. Add the 17-99 budget migration with a one-time toast test.
5. Update `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, and `.impeccable/design.json`.
6. Run unit, integration, type-check, build, accessibility, and detector gates.
7. Roll back by removing the new consumers and restoring the previous constants while keeping stored data in the compatible `movieVotes.v1` shape.

## Open Questions

- The exact rendered wording of the one-time migration notice MAY be finalized during application without changing the 16-vote migration behavior.
