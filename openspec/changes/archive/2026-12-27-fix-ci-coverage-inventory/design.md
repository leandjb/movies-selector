# Design

## Context

See `proposal.md` for the CI failure and scope. The repository already rejects missing scenario coverage and invalid aliases, but the CLI reports that result only through the generated JSON file. The current unit test checks the process status before asserting the report contents, so Vitest hides the useful list when the inventory exits 1. Compose likewise treats a non-zero nested test run as a status assertion without preserving the nested command's diagnostic in the failure message.

The four missing scenarios divide into two kinds:

```text
Existing proof, title mismatch
  -> add a validated explicit alias

Required negative behavior with no retained test
  -> add focused automated proof
```

## Goals / Non-Goals

**Goals:**

- Link every active scenario to retained automated proof without weakening exact title matching.
- Add coverage for inventory failures, stale aliases, archived-context availability, and missing archived-context behavior.
- Preserve actionable inventory and nested Compose diagnostics in CI output.
- Keep unit and integration as independently visible gates in the existing workflow.

**Non-Goals:**

- Change Corepack, pnpm, Node, Playwright, or dependency versions.
- Add fuzzy scenario matching or allow unlinked scenarios to pass.
- Change application runtime behavior, UI behavior, or test-level placement.
- Replace the existing combined `unit-integration` job unless a retained workflow guard proves that split jobs are necessary.

## Decisions

### Keep exact inventory matching and use explicit aliases

The inventory will continue matching exact normalized test titles. A scenario with different wording will receive an explicit alias only when the named test contains the observable assertions required by that scenario.

Rationale: exact matching and validated aliases preserve a reviewable contract and distinguish phrasing differences from missing proof.

Alternative rejected: fuzzy title matching could silently associate similarly named but behaviorally different tests.

### Add missing proof before completing the mapping

The `Archived change context is available` scenario can map to the retained Compose test that inspects the built image. The `Missing archived context fails the guard` scenario requires a focused negative test because checking presence in the current image does not prove failure when context is absent.

The `Spatial scenario title is reconciled` and `Unlinked scenario remains a failure` scenarios require direct unit fixtures around the inventory command: one proves a valid alias resolves a differently titled test, and the other proves an unlinked scenario exits non-zero and appears in the report.

Rationale: a scenario alias is valid only when the linked test proves the stated `WHEN` and `THEN` behavior.

Alternative rejected: mapping the two negative scenarios to broad inventory tests would create false coverage.

### Emit inventory diagnostics when the command fails

`scripts/test-maintenance.mjs` will continue writing its JSON report and, on a failing inventory run, will also emit a concise summary containing missing scenarios and validation errors. The summary will avoid raw stack traces and repeated report content.

The unit guard that invokes the script will assert the report and command diagnostics together so a process-status failure includes the actionable cause.

Rationale: the same report remains machine-readable for assertions while terminal and CI users see why the gate failed.

Alternative rejected: parsing and reprinting only inside `spec-coverage.test.ts` would leave direct `pnpm test:maintenance` failures opaque.

### Preserve nested Compose diagnostics

The Compose smoke helper will retain captured stdout and stderr, and the assertion for a failing nested service will include that output in its failure message. The test service will keep returning the underlying suite status.

Rationale: Compose can remain a faithful status boundary while its test provides the human-readable root cause.

Alternative rejected: changing the Compose service to print a special summary would duplicate Vitest and test-maintenance diagnostics.

### Strengthen the workflow guard without changing topology

The repository workflow test will continue requiring the combined job to contain `pnpm test:unit` followed by `pnpm test:integration`. A focused string-order assertion will prove integration is not reordered before the unit guard or omitted from the job.

Rationale: the current topology is sufficient; the observed failure is hidden by combined-step failure semantics, not by the job model.

Alternative rejected: splitting jobs would add CI parallelism and dependency decisions unrelated to the confirmed root cause.

## Risks / Trade-offs

- [A new alias could point to insufficient proof] -> Require the target test title to exist and verify its assertions cover the scenario before accepting the alias.
- [Printing diagnostics could leak excessive local paths] -> Print only scenario names and short validation messages, not environment values or complete file contents.
- [A missing-archive negative test could mutate the shared build context] -> Use an isolated temporary fixture or a controlled image/build-context probe and restore state after the assertion.
- [The combined job still does not reveal a skipped integration step by name] -> Preserve command order in a repository guard and rely on the unit fix to make CI reach integration.

## Migration Plan

Add failing unit and Compose tests first, observe the red state, then add valid aliases and diagnostic output. Run the maintenance inventory, unit suite, integration suite, Compose smoke suite, type check, build, strict OpenSpec validation, and the accessible browser gate before marking the tasks complete.

Rollback is limited to removing the new aliases, diagnostics, and guard assertions while retaining the existing package-manager and runtime configuration. No data migration or deployment migration is required.
