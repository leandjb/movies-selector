# Design

## Context

Details currently exists as a separate Astro route and fetches TMDB details plus IMDb fallback. The new landscape shell provides a side-panel host, and the foundations change supplies bounded response reading, storage normalization, limits, cancellation, and UI controller lifecycles. See `proposal.md` for the required user experience.

## Goals / Non-Goals

**Goals:**

- Preserve direct `/movie/` URLs.
- Add contextual board Details without leaving the carousel.
- Derive a country without IP geolocation.
- Fetch regions and providers only when needed.
- Show bounded text-only Streaming and Rent chips.
- Support D-pad, keyboard, and focus return.

**Non-Goals:**

- IP-based location, browser geolocation permission, accounts, or a backend.
- Provider logos or provider pricing.
- Synced watch availability across devices.
- Guarantees that provider availability is currently purchasable outside the source's data.

## Decisions

### Country policy

`WatchRegionPolicy` SHALL implement:

```text
valid stored region
  -> supported region extracted from navigator.languages
  -> Colombia (CO)
```

It SHALL accept only a two-letter uppercase ISO code present in the bounded TMDB region list. Browser locale hints SHALL be extracted without an IP or geolocation call. The saved code SHALL use a dedicated storage key, and failures SHALL not overwrite an existing valid choice.

`navigator.languages` can contain a language-only tag; the policy SHALL continue to the next tag and then to `CO`. A region suggestion SHALL not be described as the visitor's location, only as a browser-language suggestion.

The alternative of an IP lookup was rejected because it adds a third party/backend, exposes a personal network identifier, and weakens the static-product privacy model.

### Region and provider services

- `WatchRegionService` fetches the TMDB provider-region endpoint through the common bounded transport, normalizes at most 250 unique entries, and caches the result for the session.
- `WatchProviderService` fetches one title/country pair, normalizes Streaming and Rent arrays, caps each at 12, and keys the in-flight/cache entry by title type, TMDB id, and country.
- `BoundedBodyReader`, `CancelScope`, and the common queue from the foundations change SHALL be used for body size, timeout, retry, and stale-result handling.

Provider responses SHALL not create image requests because only provider names and required links are rendered.

### Details panel controller

`DetailsPanelController` SHALL own:

- Selected title identity.
- Open/closed state.
- Active `Watch`, `About`, or `Links` tab.
- Focus entry and restoration.
- Coordination with the shell's carousel reflow and selected-card visibility.

`CountrySelectorController` SHALL own listbox open/closed state, active country index, text-search prefix state for PC, and D-pad events. It SHALL not stack a separate modal over the panel; it changes the Watch tab into the country-selection view.

`WatchPanelController` SHALL coordinate regions, active country, and provider states. The classes SHALL use constructor injection and typed view models so jsdom and browser tests can drive them without network.

### Astro/direct-route relationship

`DetailsPanel.astro` SHALL be a component shell mounted on the board. The existing direct `src/pages/movie/index.astro` route SHALL reuse the same rendering and normalization helpers but not require the carousel host. Deep links, direct TMDB references, and board membership behavior SHALL remain intact.

The alternative of redirecting direct URLs into a board query-state URL was rejected because bookmarks and static-route behavior are part of the existing contract.

### Text-only provider categories

Provider data SHALL be normalized to:

```text
Streaming: flatrate entries
Rent: rent entries
```

Buy, free-with-ads, and other categories SHALL not be rendered by this change. Each category SHALL deduplicate by provider id/name, sort deterministically, and keep 12 at most. The selected provider action SHALL open its TMDB-provided title/provider destination or fall back to the title's TMDB page.

### Privacy and attribution

The application SHALL store only a supported ISO region. It SHALL not store `navigator.languages`, IP data, provider payloads, or location history. The Watch tab SHALL show the required TMDB/provider-data attribution and a statement that availability can change. Provider logos SHALL not be fetched.

## Risks / Trade-offs

- **[TMDB region names are inconsistent by language]** -> Sort normalized English labels while preserving exact codes; defer localization of names to a future copy decision.
- **[Provider response uses logos and many entries]** -> Ignore image fields, deduplicate, and render only 12 text chips per category.
- **[Locale region is unsupported]** -> Continue to the next locale and then `CO`; do not invent a region.
- **[Keyless build]** -> Skip region/provider requests, show availability unavailable, and preserve direct links.
- **[Panel and carousel focus conflict]** -> Use the shell's spatial focus owner and restore focus to the selected card on close.
- **[Attribution requirements change]** -> Keep the disclosure in one component and add an automated source-credit guard before implementation completes.

## Migration Plan

1. Add failing tests for country priority, malformed storage, region limits, locale fallback, and no-IP guarantee.
2. Add bounded region/provider URL builders and normalizers.
3. Add failing panel integration and accessibility tests with D-pad, focus, and direct-route coexistence.
4. Build Astro panel, country selector, tabs, and provider chips.
5. Add provider attribution to the shared disclosure.
6. Run unit, integration, a11y, type-check, build, and impeccable gates.
7. Roll back the panel by restoring direct Details links while keeping the existing direct route untouched.

## Open Questions

- The exact provider-data attribution sentence SHALL be verified against the authoritative TMDB/provider terms during implementation before any availability chip is shipped; it does not change the UI contract or request path.
