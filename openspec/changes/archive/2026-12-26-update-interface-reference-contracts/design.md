# Design

## Context

The current reference documents still describe rounded six-pixel controls, a visible compact footer, three Details tabs, text-first Close labels, Back controls, and a host-assisted Playwright setup. The repository already uses paired Markdown and Impeccable JSON references, but the new interface direction changes their contracts and the browser execution boundary.

## Goals / Non-Goals

**Goals:**

- Make one reference change the prerequisite for all subsequent UI behavior changes.
- Define one Impeccable-owned shape, focus, surface, and browser-test contract.
- Keep Smart TV and unsupported-browser fallbacks explicit.
- Make Docker the only browser execution environment.

**Non-Goals:**

- Implement the footer removal, board shell, Add dialog, or Details panel in this change.
- Add a new UI framework or styling library.
- Delete active tests merely to reduce suite size.
- Rework unrelated metadata, voting, storage, or network behavior.

## Decisions

### Reference-first implementation

The five-change sequence SHALL be encoded in `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, README guidance, and OpenSpec planning. The first change updates references only; no dependent behavior task SHALL start while those reference tasks are incomplete. This is preferred to parallel design churn because each later change otherwise risks formalizing obsolete components.

### Squircle-inspired controls with fallback

Buttons, inputs, dialogs, modals, the budget counter, readiness, provider chips, and Details surfaces SHALL share a documented squircle-inspired corner recipe. The design SHALL use standard rounded geometry as the baseline and MAY progressively enhance with a supported native corner-shape feature. Unsupported browsers, including Smart TV browsers, MUST retain the approved symmetric fallback.

Using browser-native progressive enhancement is preferred to custom masks or pseudo-element clipping because it preserves focus rings, hit testing, content flow, and contrast.

### One focus-ring recipe

The focus treatment SHALL combine a dark separation layer with a solid gold indicator and a reserved component gutter. The recipe SHALL NOT depend on blur, colored glow, or a low-opacity halo. Overflowing containers SHALL add internal focus padding or scroll padding rather than clipping the global outline.

The previous single 3px outline is retained only as a baseline color/width concept; the new contract requires complete four-edge visibility.

### Footerless shell metadata

The visible footer SHALL be removed. The source, author, and copyright information SHALL move into standard `<head>` metadata or structured data. A component-level citation panel SHALL not be retained merely to replace the footer.

External service attribution obligations SHALL be reviewed as a design task before implementation. If a visible attribution is legally required, the reference task MUST capture that as a head or inline attribution exception rather than silently restoring the footer.

### Dockerized browser boundary

Playwright SHALL be pinned to `1.66.0` in `package.json`, and browser jobs SHALL use `mcr.microsoft.com/playwright:v1.66.0-noble`. Compose SHALL expose a dedicated browser-test target or service, and README and CI SHALL invoke it. `playwright install` MUST disappear from host documentation and the Dockerfile test path.

The full unit and integration levels MAY remain Node-only, but every Chromium-backed accessibility, geometry, smoke, or end-to-end level MUST cross the same Docker boundary.

### TDD and cleanup

Every behavior change SHALL add a failing Arrange-Act-Assert test before implementation. Obsolete tests SHALL be removed only in the fifth change after an inventory maps each removal to replacement coverage and the complete suite passes. The cleanup SHALL remove outdated assertions, harnesses, and components; it SHALL NOT delete active coverage categories or levels as a shortcut.

## Risks / Trade-offs

- **[Squircle support varies by browser]** → Use a rounded fallback and test layout in the Playwright image plus source-level fallback guards.
- **[Focus halo consumes content space]** → Centralize a small focus gutter and reserve it in scroll containers instead of shrinking controls.
- **[Playwright 1.66.0 differs from current 1.66.1 package]** → Change package and lockfile together in the reference task, then prove the image and package versions in automated guards.
- **[Footer removal changes attribution visibility]** → Record the exact metadata representation and verify required service attribution before applying the shell change.
- **[Reference files already have local modifications]** → Reconcile rather than overwrite unrelated work and validate all paired references together.

## Migration Plan

1. Write failing repository-guard tests for the five-change sequence, paired Impeccable references, browser-image pin, absence of host browser installation, shape/focus recipes, and footerless shell contract.
2. Run the focused unit guards and observe the intended failures.
3. Update `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, `README.md`, `package.json`, `compose.yaml`, Dockerfile targets, and CI references.
4. Update only directly related repository guards and OpenSpec deltas, then run strict validation, Impeccable detection, focused tests, type-check, and the full Dockerized suite.
5. Roll back by restoring the previous reference contracts and package/image pin if browser-image compatibility fails before any dependent implementation starts.

## Open Questions

None. The exact standard metadata and structured-data fields are resolved in the shell design change as long as they satisfy the reference contract and service attribution requirements.
