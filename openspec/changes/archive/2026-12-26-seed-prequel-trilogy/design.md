# Design

## Context

The board currently starts from normalized storage and treats a missing board as empty. A first-visit seed must be distinguishable from an intentional Clear all, which currently removes the board key. This change depends on the one-shell UI, global coordinator, and complete side panel so the seed exercises real behavior rather than a static fixture.

## Goals / Non-Goals

**Goals:**

- Seed exactly three deterministic Star Wars prequel cards once.
- Render loading cards immediately and hydrate them independently.
- Preserve Clear/Remove emptiness across reloads.
- Reuse normal TMDB, IMDb, storage, vote, and Details paths.
- Keep persistent data small and bounded.

**Non-Goals:**

- Add a reset-demo or re-seed action.
- Persist provider, cast, overview, or image response payloads.
- Fetch all three full Details records at startup.
- Guarantee any provider or rating value.
- Force TMDB in a keyless build.

## Decisions

### Pinned identity list

The seed SHALL be a bounded constant list in episode order:

```text
Episode I   tt0120915 / TMDB 1893
Episode II  tt0121765 / TMDB 1894
Episode III tt0121766 / TMDB 1895
```

IMDb ids remain board identity. TMDB ids MAY be used by controlled fixtures and post-lookup enrichment, but production seeding SHALL enter the same IMDb-first board pipeline used for links.

Searching by localized text at startup was rejected because ranking and title localization can change.

### First-visit marker

A dedicated versioned marker, proposed as `shortlistSeed.v1`, SHALL distinguish a genuine first visit from an explicitly emptied board. The value SHALL be bounded and descriptive, for example `prequel-trilogy-v1`.

Boot logic SHALL be:

```text
board key is present OR seed marker is present
    -> do not seed

board key and seed marker are absent
    -> write seed marker
    -> add all three loading cards atomically
    -> enqueue hydration
```

A malformed existing board key counts as prior state and SHALL NOT be reseeded. Clearing the board SHALL remove or replace the board value while preserving the marker. A browser that explicitly clears all site storage becomes a first visit again.

The alternative of writing `[]` on Clear all would also work, but a dedicated marker preserves the existing `removeItem` semantics and allows future seed versioning without inferring meaning from the board key.

### Atomic seed and queue order

The three cards SHALL be inserted in one synchronous board write, in episode order, before hydration begins. Each card then enters the normal global coordinator. A failure SHALL not block siblings, and a success SHALL update only its card.

No full Details, country, or provider fetch SHALL run until the visitor opens the panel. The seeded cards use only normal card hydration at startup.

### TMDB/IMDb source flow

Each seeded IMDb id SHALL follow the existing resolver:

```text
TMDB find -> summary
TMDB miss/failure/keyless -> IMDb fallback
both unavailable -> honest error
```

The seed SHALL not contain hardcoded fetched titles, posters, or scores as substitutes for live responses. Pinned test fixtures MAY assert expected values under mocked network responses.

### Storage bounds

The marker SHALL hold only a short version string. Full records SHALL remain the bounded board objects already enforced by `LimitPolicy`. The change SHALL add storage-size tests for three loading and hydrated records.

## Risks / Trade-offs

- **[Clear all could reseed]** -> Preserve an independent marker after the board key is removed.
- **[Pinned ids are wrong]** -> Add an explicit identity verification task using approved source fixtures before implementation.
- **[First-visit behavior changes tests and UX]** -> Update empty-board scenarios to use intentional Clear/Remove or explicit `[]`, and keep an automated matrix for both seeded and empty states.
- **[Three metadata requests start at once]** -> The global coordinator owns the ceiling; no seed-specific concurrency is introduced.
- **[Localized titles differ]** -> Assert stable identities and year/type in tests; display the title returned by the configured TMDB/IMDb source without fabricated copy.
- **[A failed seed looks broken]** -> Keep three independent honest error cards, Retry-on-reload behavior, and the normal Add/Clear controls.

## Migration Plan

1. Verify the three IMDb/TMDB identity pairs and write deterministic fixtures.
2. Add failing unit and integration tests for no-storage seeding, existing board preservation, malformed storage, marker persistence, Clear, Remove, retry, fallback, queue use, and storage size.
3. Implement seed-marker storage helpers and atomic board seeding.
4. Use the normal hydration queue for all three cards.
5. Add browser tests for first-visit card selection, voting, Details, and Clear/Remove persistence.
6. Update `PRODUCT.md`, `README.md`, and the a11y matrix.
7. Run unit, integration, a11y, build, detector, and strict OpenSpec validation.

Rollback SHALL disable only first-visit seeding while preserving persisted board records and marker data; the marker need not be removed so later re-enabling does not unexpectedly restore cards for existing users.

## Open Questions

None. The marker value and key SHALL remain bounded and versioned; naming details MAY change during implementation without altering the one-time or no-reseed behavior.
