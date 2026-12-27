# Proposal

## Why

After the four behavior changes complete, the repository will retain obsolete components, controllers, CSS selectors, test harness helpers, fixtures, and assertions for the footer, progress bar, Back buttons, three-tab Details, repeated About fields, and host browser workflow. A final evidence-driven cleanup is required to keep the codebase and test suite maintainable without reducing active coverage.

## What Changes

- Build a requirement-to-test inventory across unit, integration, browser accessibility, end-to-end, Compose, and smoke coverage.
- Remove obsolete UI components and dead TypeScript/CSS only after their replacement scenarios pass.
- Remove or rewrite obsolete tests, fixtures, helpers, and maintenance scripts across every test level; active scenarios MUST remain represented.
- Remove obsolete footer, Data credits, budget progress, visible Back, three-tab Links, panel meta, poster, cast, and legacy selector artifacts.
- Remove host Playwright install paths, obsolete Docker targets, and stale package or CI references after the pinned container service is proven.
- Run the full suite and maintenance inventory from the clean Dockerized environment before any removal is accepted.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a pure post-behavior cleanup with no new externally observable requirement, so the change declares `skip_specs: true`.

## Impact

This final change affects obsolete Astro components, scripts, CSS selectors, test fixtures, unit/integration/a11y/end-to-end/Compose tests, Docker/CI cleanup, package dependencies, Impeccable recipes, and maintenance documentation. It MUST run only after `simplify-add-dialog-controls` and `refine-details-panel-surface` are complete and MUST NOT reduce active scenario coverage.
