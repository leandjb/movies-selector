# Proposal

## Why

The repository reference files still describe the earlier two-page, navbar-led interface, while the planned product direction uses one board shell, an in-place Details panel, English-only plain copy, and a deterministic first-visit seed. The contracts MUST be aligned first so later behavior and test changes use one authoritative product and design vocabulary.

## What Changes

- Update `AGENTS.md` to define reference-first change sequencing, module-level OpenSpec dependencies, English-only artifacts, no application-authored emoji, strict RFC 2119 terminology, TDD with Arrange-Act-Assert, and automated-only acceptance criteria.
- Update `PRODUCT.md` to describe the single-board experience, seeded first visit, full Details side panel, legacy-route redirect, deterministic Colombia default, and global request coordination.
- Update `DESIGN.md`, `.impeccable/design.json`, and `.impeccable/config.json` to define one sticky top bar, readiness slider state, larger TV controls, text-only branding, consistent Close placement, compact footer, bounded panel scroll, and English plain-language copy.
- Update `README.md` so setup, architecture, data flow, route compatibility, and test maps match the new contracts.
- Add automated repository guards that fail when reference files drift from the accepted module plan or when application-authored UI reintroduces emoji.
- **BREAKING**: Contributor and product references SHALL replace the old independent `/movie/` page contract with a minimal legacy redirect into the board.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `agent-guidelines`: The contributor contract SHALL require reference-first sequencing, synchronized product/design sources, automated-only acceptance, English artifacts, and a final evidence-based obsolete-test cleanup.
- `visual-theme`: The design documentation SHALL define English-only plain copy, no application-authored emoji, one sticky status bar, a readiness slider, larger TV controls, consistent Close placement, and the compact footer contract.

## Impact

- Reference and design sources: `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, and `README.md`.
- Repository and design guard tests under `tests/unit/`.
- No runtime component, network behavior, persistence behavior, or test-removal behavior is implemented by this change.
- Later changes SHALL treat this change as the source of truth and SHALL be planned or applied only after it is complete.
