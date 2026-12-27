# Proposal

## Why

A first visit currently has an empty board, so voting, carousel, side-panel, D-pad, fallback, and storage behavior cannot be exercised until the visitor imports data. A deterministic three-card seed gives visitors a useful starting point and gives tests one bounded cross-module scenario.

## What Changes

- On a genuine first visit, create three loading cards for Star Wars Episodes I, II, and III in episode order.
- Pin stable identities for `tt0120915` / TMDB 1893, `tt0121765` / TMDB 1894, and `tt0121766` / TMDB 1895.
- Resolve each card through TMDB first and IMDb fallback, using the existing board identity and global coordinator.
- Render the three skeleton cards immediately and hydrate each independently.
- Persist a separate seed marker before network work so failed fetches do not seed repeatedly.
- Preserve an empty board after Clear all or removing all cards; neither action SHALL reseed on reload.
- Keep detailed metadata, cast, providers, and payloads out of persistent storage.
- **BREAKING**: The first-visit board is no longer empty.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shortlist-import`: The initial board SHALL contain a deterministic three-card prequel seed once per first visit and SHALL not reseed after explicit removal.
- `voting`: Seeded ready cards SHALL participate in the normal budget, selection, voting, winner, remove, and clear flows.
- `metadata-fetch`: The three seed hydrations SHALL use TMDB-first/IMDb-fallback work through the global coordinator without duplicating requests.
- `accessibility`: The seeded first visit SHALL remain keyboard/D-pad operable with loading, ready, failed, and Details states.

## Impact

- Board boot and storage modules, including a new bounded seed marker key.
- Seed fixture identities and deterministic MSW/a11y fixtures for metadata and providers.
- First-visit, clear, remove, retry, session-compatibility, storage-size, and side-panel tests.
- `PRODUCT.md`, `README.md`, and design/test references that currently promise an empty first visit.
