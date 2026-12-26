# Design

## Context

The repository has unit, integration, and Playwright accessibility suites with shared support and existing guard tests. Earlier planned changes replace old layout, navigation, card controls, budget limits, Clear all confirmation, Details routing, and import entry behavior; their tests will temporarily coexist during apply.

## Goals / Non-Goals

**Goals:**

- Apply this change last, after all predecessor changes are green.
- Create a traceable inventory from requirements to retained automated tests.
- Remove duplicate and obsolete tests without lowering coverage.
- Consolidate fixtures only where the test contract remains easier to understand.
- Require explicit Arrange, Act, Assert phases.

**Non-Goals:**

- Changing runtime behavior.
- Optimizing test duration by deleting slow normative states.
- Refactoring source code for unrelated quality reasons.
- Replacing automated visual, contrast, geometry, or keyboard proof with manual review.

## Decisions

### Requirement-to-test inventory

The cleanup SHALL build a temporary audit matrix with:

- Change/spec requirement.
- Retained test file and test name.
- Test level: unit, integration, accessibility, or repository guard.
- Public boundary asserted.
- State/error/edge cases covered.
- Redundant candidate status and evidence.

The matrix SHALL not be committed as a permanent report unless the project already has an established generated-report mechanism. It is used to decide removals and confirm no remaining requirement loses its only proof.

### Removal classes

A test MAY be removed or rewritten for one of these reasons:

1. Exact duplicate of retained behavior and boundary.
2. Assertion of a requirement intentionally removed by an approved change.
3. Implementation-specific selector now superseded by an equivalent user-observable contract.
4. Redundant fixture case where parameterization preserves every behavior.

A test MUST NOT be removed merely because it is slow, has shared setup, or overlaps part of another test's flow.

### AAA enforcement

Repository guards SHALL inspect every `it`/`test` body that is touched by the cleanup. Each retained or rewritten test SHALL contain `// Arrange`, `// Act`, and `// Assert` in order. Shared setup MAY use helpers, but the visible body SHALL identify the phases.

### Cleanup sequence

1. Verify predecessor changes and focused suites are green.
2. Generate the requirement-to-test inventory.
3. Mark candidates as duplicate, obsolete, retained, or replace.
4. For every obsolete test, identify the replacement requirement and proof.
5. Remove or parameterize candidates in small batches.
6. Run the smallest affected suite after each batch.
7. Run unit, integration, a11y, type-check, build, `impeccable detect`, and strict OpenSpec validation.
8. Review `git diff` for accidental runtime edits.

### Defect policy

If cleanup exposes a real runtime defect, the cleanup SHALL stop. The defect SHALL be fixed in the predecessor change if it is directly coupled, or moved into a separate proposal if it is unrelated. Cleanup SHALL not hide the defect by weakening a test.

## Risks / Trade-offs

- **[Coverage decreases unnoticed]** -> Use the requirement-to-test matrix and full-suite gates before deleting obsolete assertions.
- **[Fixture consolidation hides edge cases]** -> Prefer named table cases that retain each scenario's semantic title.
- **[Runtime code changes enter cleanup]** -> Keep a test-only diff review gate and move defects out.
- **[Cleanup is attempted too early]** -> Make the four predecessor changes explicit prerequisites in tasks and proposal.

## Migration Plan

The cleanup follows no runtime migration. It SHALL start only after the foundations, TV board UI, title search, and watch panel artifacts have been applied and verified. Rollback is a test-only revert of removed assertions if a coverage gap is discovered.

## Open Questions

- The audit matrix format MAY be plain session working data or temporary diff notes; it MUST NOT add a new permanent report unless a later change explicitly introduces one.
