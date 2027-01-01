# Design

## Context

See `proposal.md` for the motivation. The repository already has `scripts/test-maintenance.mjs`, before/after metrics, aliases, prerequisite lists, placements, and removal candidates, but its current inventory recognizes only unit, integration, and accessibility tests. Docker currently has a mix of retained compatibility services and repeated package-manager bootstrap commands that the preceding toolchain change will replace.

This change is the tenth and final implementation change. It MUST operate on a fully green tree, use the completed specifications as the source of truth, and SHALL NOT silently alter runtime behavior.

## Goals / Non-Goals

**Goals:**

- Make test-removal eligibility reproducible from OpenSpec requirements, exact test titles, aliases, and completed changes.
- Cover all maintained automated levels without creating an artificial duplicate regression project.
- Remove only proven-obsolete files, obsolete components, and repository Docker artifacts with no retained consumer.
- Verify every retained Docker path after project-scoped cleanup.
- Keep every retained or rewritten test AAA-compliant.

**Non-Goals:**

- No runtime redesign, new user behavior, new dependencies, or speculative performance changes.
- No global Docker pruning and no deletion of another Compose project's resources.
- No removal of Chromium 79 or another legacy path while an active specification or matrix requires it.
- No cleanup based only on file age, similar setup, test duration, or human visual review.

## Decisions

### D1. One inventory owns removal eligibility

`scripts/test-maintenance.mjs` SHALL produce a machine-readable before report and an after report. It SHALL discover:

- active requirements and scenarios from the main specs and completed active deltas;
- exact or aliased test titles at every `tests/` level;
- the logical level and regression classifications;
- completed-change prerequisites;
- removal candidates and their superseding requirements;
- retained replacement files and commands;
- invalid aliases and missing scenarios.

The removal list is evidence, not a task-generation shortcut. A candidate without a completed superseding requirement and retained replacement proof SHALL remain. A second cleanup script is rejected because parallel inventories could disagree.

### D2. Regression is a classification, not a redundant test project

Regression assertions SHALL remain in the physical suite at the lowest sufficient level. The inventory SHALL classify them through candidate or placement metadata. This avoids a duplicate `tests/regression/` project that reruns the same unit, integration, accessibility, or end-to-end setup.

### D3. Docker artifact consumers are resolved before deletion

The Docker audit SHALL combine:

- normalized `docker compose config --format json`;
- Dockerfile stage names and `FROM ... AS` edges;
- package scripts, README commands, OpenSpec requirements, CI workflows, and test references;
- project-scoped container, image, volume, and network names reported by Compose.

An artifact is removable only when it has no active consumer or its only consumer is itself obsolete. Chromium 79 remains a required consumer while the active `e2e-verification`, `dev-environment`, and compatibility matrix retain it. If an earlier approved change removes that requirement, cleanup MAY remove the service and stage in the same evidence record.

### D4. Teardown uses project identity and exact retained outputs

Post-removal verification SHALL use Compose project commands, labels, and declared names. The supported teardown is project-scoped, such as `docker compose down --remove-orphans --volumes` followed by a specifically resolved local image removal when the Compose command itself cannot remove it.

Global `docker system prune`, global prune variants, broad label wildcards, name-based process killing, and unrelated daemon resource deletion are rejected. After teardown, retained services SHALL be rebuilt and their documented smoke commands rerun.

### D5. Cleanup follows a two-phase TDD gate

The maintenance-tool phase SHALL be test-driven:

1. Add failing AAA unit tests for all-level inventory, stale aliases, missing replacement proof, Docker consumer resolution, legacy protection, and rejection of global pruning.
2. Extend the maintenance scripts and data files until focused unit tests pass.
3. Generate a before report on the unchanged test and Docker state.
4. Apply only evidence-approved removals.
5. Generate an after report and compare scenario coverage and suite metrics.

Every new or rewritten test body SHALL include `// Arrange`, `// Act`, and `// Assert` in order. Runtime production code is not part of this change; a discovered defect returns to the applicable predecessor or a new proposal.

### D6. The completion proof is level-specific

Cleanup SHALL verify:

- unit and integration with `pnpm test`;
- accessibility through `docker compose run --rm browser-test`;
- Compose smoke and toolchain smoke through their package commands;
- hermetic end-to-end through `docker compose run --rm e2e`;
- required legacy end-to-end through its retained Compose service;
- the GitHub Actions workflow shape through repository guards and `actionlint`;
- live-smoke configuration contract without turning the published-site smoke into a required online source of release truth;
- `astro check`, production build, Impeccable, inventory before/after comparison, and strict OpenSpec validation.

The Docker and CI checks SHALL also prove that package-manager bootstrap remains pinned, so cleanup cannot reintroduce the Corepack drift it is intended to eliminate.

## Risks / Trade-offs

- **[Risk] A title-based alias masks missing behavior.** -> Require a resolved file and retained test title, and fail on stale aliases.
- **[Risk] Consolidation reduces the number of tests without proving identical behavior.** -> Preserve scenario and observable-boundary links in the before/after report.
- **[Risk] Runtime resources cannot be inferred from static Docker files alone.** -> Combine normalized Compose output, build dependencies, project labels, and retained commands.
- **[Risk] Project-scoped teardown leaves unrelated labels or untagged build cache.** -> Leave unrelated resources untouched and remove only exact objects resolved for this Compose project.
- **[Risk] Live smoke is non-deterministic.** -> Validate its command and workflow contract in the blocking cleanup; preserve deployment/live execution semantics from the end-to-end specification.

## Migration Plan

1. Confirm that `redesign-winner-reveal` and every prior predecessor are archived and green.
2. Add failing maintenance-tool and Docker-audit tests.
3. Extend the inventory and create the before report.
4. Remove only candidates authorized by that report.
5. Update references and supported commands.
6. Run project-scoped teardown, rebuild retained services, and execute all documented levels in Docker where required.
7. Generate the after report, compare metrics and scenario counts, validate strict OpenSpec, then archive.

Rollback is a revert of the cleanup-only edits and a rebuild from the pinned toolchain. No runtime migration is required.
