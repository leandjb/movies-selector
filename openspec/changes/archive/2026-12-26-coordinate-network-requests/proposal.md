# Proposal

## Why

Board hydration is bounded by one queue, but title search, full Details, country, and provider work still use separate concurrent scopes. A single visible action can therefore overlap unrelated requests and make stale UI races harder to control as the side panel grows.

## What Changes

- Introduce one request coordinator for board hydration, TMDB/IMDb resolution, title search, full Details, regions, and providers.
- Keep at most three network requests in flight across the application.
- Give user-driven foreground work priority over background hydration without discarding valid queued board work.
- Deduplicate matching request keys and cache bounded successful responses for the current session.
- Cancel or invalidate superseded search, movie, country, and provider requests before their results reach rendering.
- Preserve 10-second timeouts, bounded response bodies, one-retry limits, fixed hosts, and per-movie request ceilings from the central `LimitPolicy`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `metadata-fetch`: The network contract SHALL apply one global concurrency budget and stale-result policy across every TMDB, IMDb, Details, search, region, and provider request.

## Impact

- Network and cancellation primitives in `src/lib/queue.ts`, `src/lib/limits.ts`, metadata services, watch services, and future Details services.
- Board, search, and side-panel controllers that enqueue or cancel user-driven work.
- Unit and integration network tests for priority, concurrency, retry, cancellation, deduplication, timeout, and stale-result rejection.
- No external dependency is required.
