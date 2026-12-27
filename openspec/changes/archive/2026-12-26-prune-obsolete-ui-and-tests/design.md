# Design

## Context

The four preceding changes intentionally supersede existing UI, tests, styles, controllers, and browser commands. Several obsolete surfaces will still exist until the behavior changes are proven because the repository requires replacement coverage before cleanup. This change is the last pass, not a feature implementation.

## Goals / Non-Goals

**Goals:**

- Inventory obsolete components and scenarios across every testing level.
- Remove dead UI and tests only after equivalent or stronger evidence is green.
- Keep unit, integration, a11y/browser E2E, Compose, and smoke responsibilities explicit.
- Leave the repository and CI with one supported browser path.

**Non-Goals:**

- Remove an active requirement because it is inconvenient to test.
- Delete the unit, integration, a11y, Compose, or E2E levels wholesale.
- Change observable behavior that should have been implemented in an earlier change.
- Relax TDD, strict OpenSpec, accessibility, Impeccable, or full-suite gates.

## Decisions

### Requirement-to-test inventory

Cleanup SHALL begin with a machine-readable or reviewable inventory mapping every candidate removal to:

1. the superseding requirement or spec;
2. the replacement unit/integration/browser scenario;
3. the command that proves the replacement;
4. the obsolete file, helper, selector, or assertion;
5. approval to remove it.

Candidates without replacement coverage remain.

### All levels are reviewed, none is discarded blindly

The inventory SHALL scan unit, integration, a11y, Playwright E2E, Compose, smoke, repository guard, fixture, and support files. Removing a file from one level is allowed only when the same requirement remains proven at the appropriate level. The suite categories remain after cleanup unless a later separate requirement explicitly replaces one.

### Dead UI removal follows application reachability

Components and controllers are removed only after no production import, event listener, CSS selector, accessible name, route, or test intentionally targets them. Candidate categories include:

- footer, Attribution, and Data credits controller;
- budget progress bar;
- visible Back controls and `.modal__cancel`;
- Links tabpanel and source-specific Details renderer;
- panel metadata, poster, cast, repeated identity renderers;
- obsolete country-selector or modal flow fragments;
- stale design recipes, maintenance scripts, and host Playwright install guidance.

### Browser and Compose cleanup

Once the Playwright 1.66.0 container path is proven, obsolete host browser commands, duplicate Docker targets, stale CI steps, and package/test references SHALL be removed. Browser suites MUST remain executable from the pinned container and MUST still gate CI.

## Risks / Trade-offs

- **[Coverage falls while the file count drops]** -> Compare the before/after inventory and fail cleanup unless every active requirement still maps to a replacement test.
- **[A component appears unused only because of dynamic imports]** -> Search imports, HTML ids, event selectors, CSS, test fixtures, route references, and build output before removal.
- **[Current worktree contains unrelated modifications]** -> Reconcile changes in touched files and do not overwrite unrelated work.
- **[Old tests encode obsolete presentation but useful domain behavior]** -> Rewrite assertions first; remove only after the domain scenario passes through the replacement UI.

## Migration Plan

1. Run and save the current full inventory and green baseline across unit, integration, Dockerized Playwright, Compose, strict OpenSpec, build, type-check, and Impeccable.
2. Create candidate-removal inventory entries and replacement links for every obsolete artifact.
3. Remove obsolete production UI, controllers, selectors, and dead dependencies one coherent group at a time, verifying focused suites after each group.
4. Rewrite superseded tests before deleting obsolete assertions and verify the requirement still has automated proof.
5. Run the complete suite after test cleanup, repeat the inventory comparison, and fail if any active scenario disappeared.
6. Update README and maintenance documentation, then run final strict OpenSpec, `astro check`, build, detector, unit, integration, Dockerized browser, and Compose proofs.
7. Rollback any removal group that changes behavior or breaks unrelated reachability; do not restore an obsolete UI merely to satisfy an outdated test.

## Open Questions

None. The inventory is the only safe mechanism for deciding the final deletion set.
