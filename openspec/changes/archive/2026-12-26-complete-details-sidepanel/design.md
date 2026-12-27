# Design

## Context

The board now mounts a side panel, but that panel contains placeholder About/Links content, fixed overflow, competing country click handlers, and no selected-card synchronization. A separate `/movie/` page still owns full TMDB and IMDb rendering. This design replaces that split after the shell and request coordinator changes are available.

## Goals / Non-Goals

**Goals:**

- Make the side panel the only interactive Details view.
- Keep selected card and panel identity synchronized.
- Support complete, honest content with bounded internal scroll.
- Give country and provider work one controller and one deterministic recovery path.
- Preserve valid legacy URLs through minimal static redirects.
- Provide complete keyboard, D-pad, focus, and reduced-motion behavior.

**Non-Goals:**

- Persist full overviews, cast, providers, or redirect payloads in `localStorage`.
- Guarantee current provider availability.
- Fetch provider logos or use IP geolocation.
- Replace external TMDB/IMDb links with copied provider content.
- Remove obsolete route tests before equivalent panel coverage exists.

## Decisions

### Lazy full Details

The board SHALL keep its lightweight persisted `Movie` record. Opening or selecting a card SHALL request full Details lazily through the global coordinator. Basic facts from the persisted card SHALL render synchronously, then async content SHALL replace only the matching card's placeholders.

Each panel selection SHALL own a generation token. Switching card clears the body, resets scroll, cancels the prior token, starts the next request, and rejects stale responses.

Fetching full data for every board card at startup was rejected because it increases network work and storage pressure for content the visitor may never open.

### Tab model and bounded scroll

The panel SHALL keep a fixed outer height aligned with the carousel and use three persistent tabs:

- **About**: poster, title, year, score, runtime, genres, overview, and up to ten cast members.
- **Watch**: country control, supported regions, Streaming, Rent, attribution, and explicit states.
- **Links**: trailer, TMDB page, and IMDb page.

Only the active tab body SHALL scroll. Tabs and the text-first Close action SHALL remain fixed. `overscroll-behavior: contain` SHALL keep the board behind it stationary.

Left and Right move between tabs. Down enters the active body. Up and Down scroll or move between actionable controls. Escape or Back exits the selector first, then the panel.

### Selected-card synchronization

The board's selected identity SHALL be the single source of truth. When selection changes:

1. The card and rail update immediately.
2. The panel clears prior body content synchronously.
3. The panel renders basic selected-card facts.
4. Current async work is canceled.
5. New full Details and watch work enters the coordinator.

Focus remains on the newly selected card. Closing Details updates the stored origin to that card before restoring focus.

### Country ownership and policy

`WatchPanelController` SHALL be the sole owner of the country control, selector visibility, loading, Retry, and provider refresh. DetailsPanel and board-page code SHALL not attach independent country click handlers.

The policy SHALL be:

```text
valid saved supported region -> saved
otherwise                   -> CO
```

Browser-language suggestions SHALL be removed. The UI MAY persist a country only after explicit selection. At most ten region rows SHALL be visible while the full normalized list remains bounded.

Retry SHALL know whether the failure was regional or provider-specific. Regional Retry reloads regions; provider Retry reloads availability for the current title and country.

### Error and empty states

Region failure keeps CO selected and the dropdown hidden. Provider failure keeps the panel open with Retry and the current country. No-provider state removes provider rows but keeps attribution. Keyless state avoids TMDB and does not invent watch availability.

The panel SHALL use short English error copy and retain usable IMDb links even if both metadata sources fail.

### Minimal redirect compatibility

`src/pages/movie/index.astro` SHALL stop rendering an independent Details interface. It SHALL become a small compatibility shell that redirects valid IMDb or TMDB references to the board using a bounded query, with a short no-script link as fallback. The board SHALL parse that query, resolve as needed, and open the panel.

The alternative of returning 404 for old URLs was rejected because external bookmarks and old links would break without product need. The alternative of retaining the full page was rejected because it duplicates UI, network paths, and tests.

## Risks / Trade-offs

- **[Scroll traps D-pad focus]** -> Use explicit tab/body zones, visible focus, scroll-into-view for actions, and browser-level tests for 16:9 and ultrawide.
- **[Panel and card loads race]** -> Use selection generations plus the global coordinator.
- **[Country selector opens empty]** -> One owner, a disabled/loading control, and hidden-root-on-empty behavior.
- **[Redirect loops or invalid params]** -> Validate bounded `id` and `tmdb` references before redirect and then show the board error state.
- **[Old deep link names a title absent from board]** -> Use a temporary Details context with Add to board rather than silently adding or inventing membership.
- **[Removing route UI invalidates old tests]** -> Keep tests until `prune-obsolete-tests` inventories equivalent side-panel coverage.

## Migration Plan

1. Add failing integration and a11y tests for full panel fields, internal scroll, focus lifecycle, selected-card synchronization, stale responses, country failure/retry, and redirect behavior.
2. Add full-Details loading to the panel through the coordinator while preserving existing board records.
3. Make the panel selection-driven and update the controller origin on each selected card.
4. Consolidate country click ownership and implement saved-region-or-CO behavior.
5. Populate About and Links, remove the full Details link, and bound the panel body.
6. Replace `/movie/` content with compatibility redirect behavior.
7. Run unit, integration, a11y, build, detector, and strict validation.
8. Leave obsolete route tests in place until the final cleanup change proves replacement coverage and removes them.

Rollback SHALL restore the prior direct Details route and disable only the new panel tabs; board persistence and network limits remain unchanged.

## Open Questions

None. The exact compatibility query name MAY be chosen during implementation as long as it is bounded, base-path safe, validated, and documented in the static deployment tests.
