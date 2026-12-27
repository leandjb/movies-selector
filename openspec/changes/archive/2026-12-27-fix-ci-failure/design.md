# Design

## Context

See `proposal.md` for the CI failure and scope. The affected mechanism has two parts: Docker excludes `openspec/changes/archive` even though repository guards read it, and the test-maintenance inventory cannot map 12 spatial-navigation scenarios to their existing integration or accessibility test titles.

## Goals / Non-Goals

**Goals:**

- Preserve archived OpenSpec change metadata in Docker test build contexts.
- Reconcile the 12 missing scenario names to retained tests that prove the same behavior.
- Keep missing-scenario detection and cleanup evidence strict.
- Add automated proof for the repaired guard behavior.

**Non-Goals:**

- Change application runtime behavior or UI copy.
- Remove or rewrite valid existing tests without scenario-level replacement evidence.
- Change the pinned Node, pnpm, or Playwright versions.

## Decisions

### Keep archived changes in repository build contexts

The Docker ignore configuration will continue excluding dependencies, secrets, coverage, distribution output, and agent/tool metadata. It will no longer exclude `openspec/changes/archive`.

Rationale: archived completed changes are source data for the test-maintenance inventory and cleanup guards, not generated output. Excluding them makes an image disagree with the host working tree.

Alternative rejected: copying only selected archive directories into the image would duplicate repository structure and could drift. Keeping the complete archive directory is simpler and consistent.

### Reconcile scenarios through existing aliases

The fix will map each of the 12 missing scenario names to a retained integration or accessibility test only when that test already contains the asserted behavior. Prefer renaming a test title when it is practical and still accurate; use `tests/maintenance/aliases.json` for cases where one test proves several related scenarios.

Rationale: aliases preserve a precise boundary between scenario intent and test arrangement. They also let the inventory distinguish true missing coverage from title phrasing differences.

Alternative rejected: making the inventory fuzzy or disabling missing-scenario failures would hide real coverage regressions.

### Prove Docker context and cleanup behavior

The Compose smoke suite and unit repository guard will verify that archive metadata is present or fail if it is absent. The existing scenario inventory test will remain red until every scenario has an exact title match or valid alias.

Rationale: the repair needs to prove the original failure mode, not merely make CI return zero.

## Risks / Trade-offs

- `[Archive context grows larger]` -> Only source OpenSpec Markdown is added; dependencies and generated files remain excluded.
- `[An alias points to a test that does not prove the scenario]` -> Each alias must name a test containing observable assertions for that behavior, and the inventory must reject stale aliases.
- `[A test title is broad enough to cover many scenarios]` -> Use explicit aliases for distinct scenarios and keep the test title testable and descriptive.

## Migration Plan

Update `.dockerignore`, add or correct the 12 maintenance aliases, and run the unit and Compose suites. Rollback consists of restoring the excluded archive line and alias entries if the guard reports false positives. No runtime migration or deployment change is required.
