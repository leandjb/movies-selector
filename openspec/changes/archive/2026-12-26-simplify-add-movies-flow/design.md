# Design

## Context

See `proposal.md` and the delta specs. The existing Add dialog already has working search, link, username, and Gist services, but its first screen presents three unrelated choices and the controller owns several ad hoc screen transitions. The change SHALL reorganize presentation and focus while preserving the current domain and network pipelines.

## Goals / Non-Goals

**Goals:**

- Make title search the default, shortest route.
- Put all other input methods behind one Advanced imports branch.
- Preserve bounded parsing, deduplication, full-board handling, request cancellation, and summaries.
- Give Back and Close deterministic focus behavior.
- Support one-row or compact layouts in Mobile landscape.

**Non-Goals:**

- Add a backend or new data source.
- Change accepted IMDb/TMDB identifiers, Gist formats, or board limits.
- Redesign the title-search service or request coordinator.
- Persist import-form state across reloads.

## Decisions

### Two-level screen state

The dialog SHALL own a small state machine:

```text
MAIN
  -> SEARCH
  -> ADVANCED
       -> LINK
       -> USERNAME
       -> GIST
```

Only one screen SHALL be visible. Search and import services SHALL remain separate dependencies of the controller instead of being duplicated in view components.

Keeping all three choices at the root was rejected because it gives equivalent visual weight to the common and advanced paths.

### Search remains one action deep

`Search by title` SHALL open the existing title-search form. Selecting a result SHALL still use the current board bridge and close the dialog only after the add path completes.

The alternative of moving search into Advanced imports was rejected because title search is the lowest-friction route for new visitors.

### Advanced imports keep three routes

Advanced imports SHALL show:

```text
Paste an IMDb or TMDB link
Import from GitHub username
Import from a Gist URL or ID
```

The existing `GistImport` component SHALL be composed into two route-specific forms or coordinated by one component with explicit mode state. A username route SHALL show a picklist; a Gist reference route SHALL load and review one Gist directly.

Combining username and Gist URL in one unlabeled field was rejected because errors and next actions differ by route.

### Focus and cancellation ownership

The dialog controller SHALL own the active screen, origin, and Back behavior. Back SHALL pop one screen and restore focus to the trigger that opened that screen. Close or Escape SHALL cancel pending search/import work, close the modal, and restore focus to `#add-movies`.

`Enter` activation SHALL be delegated through the existing spatial focus model rather than global guessing.

### Responsive composition

PC and TV ultrawide SHALL use a centered vertical choice stack. Mobile landscape SHALL use two columns at the main level and three compact choices in Advanced imports. The dialog body SHALL scroll internally so Close and Back remain visible.

## Risks / Trade-offs

- **[More screens add Back transitions]** → Model screens explicitly and prove every transition in unit and browser tests.
- **[Existing link and Gist controls share IDs]** → Preserve single DOM instances and switch visibility; do not duplicate IDs.
- **[Advanced forms can grow beyond short landscape height]** → Keep a fixed header/actions shell and scroll only the body.
- **[Cancel can arrive during network work]** → Invalidate title search, Gist discovery, and import generations on Close.
- **[A nine-card board can disable the trigger]** → Shell tests SHALL prove the trigger state, while Add-flow tests continue to reject full-board submissions defensively.

## Migration Plan

1. Write failing integration and accessibility tests for the main two-choice screen, every Advanced route, Back, Escape, focus return, loading, empty, failure, duplicate, and full-board states; observe red.
2. Introduce the screen-state machine and active-screen visibility while preserving existing services.
3. Split direct-link, username, and Gist-reference presentation and reconnect their current submission pipelines.
4. Apply responsive modal composition, compact labels, bounded scroll, and D-pad focus helpers.
5. Refactor duplicated flow switching only after focused tests are green.
6. Run `pnpm test:integration`, `pnpm test:a11y`, `pnpm exec astro check`, `pnpm build`, and strict OpenSpec validation.

Rollback SHALL restore the previous three-choice dialog while retaining the existing search, link, and Gist domain services.

## Open Questions

None.
