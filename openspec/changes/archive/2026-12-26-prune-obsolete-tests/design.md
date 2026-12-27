# Design

## Context

The completed behavior changes will supersede assertions for the independent Details route, dual status surfaces, old Close/Back geometry, row-only title search, browser-locale country selection, and an empty first visit. Current suites also enforce scenario-name coverage and Arrange-Act-Assert structure, so cleanup must be evidence-driven rather than a broad deletion pass.

## Goals / Non-Goals

**Goals:**

- Produce a machine-readable requirement-to-test inventory.
- Remove only obsolete or redundant tests with active replacements.
- Keep tests at the lowest level that proves their behavior.
- Preserve browser coverage for rendering, focus, D-pad, contrast, and motion.
- Record test counts and duration before and after cleanup.

**Non-Goals:**

- Remove tests to make the suite green.
- Change runtime product behavior to satisfy cleanup.
- Delete fixtures merely because a file is no longer referenced by one test.
- Reduce active OpenSpec scenarios or accessibility states.
- Replace automated proof with manual review.

## Decisions

### Inventory as source of deletion evidence

The cleanup SHALL use an automated inventory generated from active OpenSpec specs and test titles/files. Each row SHALL contain:

```text
scenario -> level -> test file -> test title -> state
active | redundant | obsolete | missing
```

Deletion SHALL require an `obsolete` or `redundant` row linked to a replacement test. `missing` SHALL fail. A candidate with only a conceptual explanation and no inventory row SHALL remain.

The alternative of reviewing files manually was rejected because it cannot prove scenario preservation at scale.

### Lowest-sufficient-level placement

Pure state, parsing, bounds, normalization, and network coordination SHALL remain in unit tests. Astro markup, controller wiring, storage, and mocked interaction SHALL remain in integration tests. Pixel contrast, real focus order, D-pad, motion, backdrop filters, and geometry SHALL remain in Chromium a11y tests.

A browser test that duplicates pure logic MAY be removed only when its browser-specific assertion is not needed. A unit test MUST NOT be removed merely because an integration or browser test exists.

### Shared fixtures and parameterization

Repeated route, card, country, and seed fixtures SHALL be consolidated into existing support modules. Related country states SHALL be parameterized within one AAA-compliant body where it preserves an explicit named scenario or through generated `it` entries whose titles preserve scenario names.

The cleanup SHALL not create one test body with multiple unrelated scenarios.

### Baseline and post-cleanup gates

Before deletion, the change SHALL run and record:

- `pnpm test:unit`
- `pnpm test:integration`
- `pnpm test:a11y`
- test count and duration per level
- strict OpenSpec validation

After deletion, the same commands SHALL pass and the inventory SHALL show no missing active scenario. Count or duration MAY increase only when it corresponds to new active behavior that remains from predecessor changes; unrelated growth SHALL block cleanup.

### Known removal categories

Likely removal categories are:

- Independent `/movie/` rendering and membership tests superseded by panel and redirect tests.
- Old two-header/two-footer DOM and geometry assertions.
- Old first-visit empty-board assertions superseded by the seeded prequel state.
- Row-only search assertions superseded by result-to-Back navigation.
- Browser-locale country fallback assertions superseded by saved-region-or-CO behavior.
- Emoji-dependent labels, artwork, and score selectors.

No category SHALL be removed automatically; each test still requires an inventory link.

## Risks / Trade-offs

- **[Scenario-name matching is text-fragile]** -> Retain the existing explicit scenario-title guard and add normalized inventory parsing with clear failures.
- **[One parameterized test hides multiple cases]** -> Keep generated test names and Arrange-Act-Assert bodies attributable to each scenario.
- **[Cleanup removes useful regression coverage]** -> Require a replacement link and full pre/post suite proof.
- **[A11y suite becomes slower]** -> Consolidate setup per fixture and keep deterministic pure cases outside Chromium.
- **[Old tests reference files no longer present]** -> Inventory supports superseded state and removes only after the redirect/placeholder build output is verified.

## Migration Plan

1. Run all predecessor changes and full-suite baselines.
2. Add failing cleanup inventory tests that identify active, missing, redundant, and obsolete rows.
3. Generate and validate the requirement-to-test report.
4. List removal candidates and their replacement tests.
5. Remove or consolidate one candidate group at a time, rerunning its focused level.
6. Run the complete unit, integration, and a11y suites after every group.
7. Compare count/duration and scenario inventory against baseline.
8. Update test documentation and `AGENTS.md` only if the cleanup policy changes.
9. Run build, detector, type-check, and strict OpenSpec validation.

Rollback SHALL restore the removed test group and its fixture from version control before any runtime change is considered.

## Open Questions

None. Baseline thresholds are measured from the repository state immediately before cleanup rather than hardcoded durations, because CI hardware may vary.
