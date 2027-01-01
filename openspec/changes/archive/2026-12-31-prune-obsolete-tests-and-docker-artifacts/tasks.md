# Tasks

## 1. Preconditions and Baseline

- [x] 1.1 Confirm that `update-agent-guide-and-toolchain`, `polish-board-controls`, `stabilize-board-geometry`, `redesign-movie-card`, `refine-details-panel`, `harden-dpad-focus`, `fix-country-selector-full-list`, `add-portrait-mobile-feed`, and `redesign-winner-reveal` are archived and green. Verify that `pnpm exec openspec list --json` lists none of them as active and that `pnpm exec openspec validate prune-obsolete-tests-and-docker-artifacts --strict` exits zero.
- [x] 1.2 Capture the untouched before state with `pnpm test:maintenance` and the retained suite commands. Verify that scenario coverage, prerequisite completion, AAA conformance, and the existing baseline report all pass before a candidate is removed.
- [x] 1.3 Verify the requested cleanup scope: only obsolete or discontinued tests, components, helpers, fixtures, Vitest projects, scripts, and Docker artifacts MAY be removed; production behavior SHALL NOT change. Verify the working diff contains no behavior change before the removal inventory authorizes one.

## 2. Maintenance Inventory (red, then green)

- [x] 2.1 Add unit tests for `scripts/test-maintenance.mjs`, every body with Arrange-Act-Assert comments. They SHALL cover discovery of unit, integration, accessibility, regression, Compose smoke, toolchain smoke, end-to-end, and live-smoke levels; exact replacement links; stale aliases; missing replacement proof; and unchanged active-scenario coverage. Verify that the focused maintenance test command fails.
- [x] 2.2 Extend `scripts/test-maintenance.mjs` and `tests/maintenance/*.json` to satisfy design D1 and D2. Preserve exact scenario titles, completed-change prerequisites, and valid replacement aliases. Verify that `pnpm test:unit -- test-maintenance aaa-structure` passes.
- [x] 2.3 Generate and inspect the machine-readable before report with `pnpm test:maintenance`. Verify that it names every removal candidate's category, superseding requirement, replacement file and title, focused command, and retained level.

## 3. Docker Artifact Inventory (red, then green)

- [x] 3.1 Add unit tests with Arrange-Act-Assert comments for Compose service, Dockerfile stage, named image, named volume, network, build argument, CI, package-script, README, and OpenSpec consumer resolution. The tests SHALL also prove that an active Chromium 79 requirement protects the legacy path and that global prune commands are rejected. Verify that the focused Docker-maintenance suite fails.
- [x] 3.2 Implement the project Docker consumer audit from normalized Compose output and static repository references. Emit actionable retained, removable, and protected-legacy records. Verify that `pnpm test:unit -- docker-maintenance` and the Docker guard portion of `pnpm test:maintenance` pass.
- [x] 3.3 Update the Compose smoke tests with Arrange-Act-Assert comments to reject a removed service, stale volume, unsupported package script, unconsumed stage, or stale Docker documentation reference. Verify that `pnpm test:compose` passes on the retained artifact set.

## 4. Test and Component Depuration

- [x] 4.1 Consolidate or remove only inventory-authorized unit tests and helpers. For each candidate, run its recorded focused replacement command first and verify that `pnpm test:unit -- <replacement>` passes; every rewritten test SHALL retain Arrange, Act, and Assert comments.
- [x] 4.2 Consolidate or remove only inventory-authorized integration and accessibility tests. Verify replacement commands at the unit or integration boundary and through `docker compose run --rm browser-test`; no browser-only contrast, focus, or motion behavior SHALL be moved to a non-browser level.
- [x] 4.3 Consolidate or remove only inventory-authorized Compose, toolchain, end-to-end, and live-smoke contract tests. Verify `pnpm test:compose`, `pnpm test:toolchain`, `docker compose run --rm e2e`, and the workflow-level live-smoke guards. Every added or retained test body SHALL pass the AAA guard.
- [x] 4.4 Remove only inventory-authorized obsolete Astro components, selectors, styles, fixtures, and helpers. Verify `pnpm test`, `docker compose run --rm browser-test`, and `pnpm build` pass with no deleted public behavior or active scenario.

## 5. Docker Artifact Depuration

- [x] 5.1 Remove only Dockerfile stages, Compose services, named images, volumes, networks, build arguments, commands, and helper files classified as unused by the Docker inventory. Keep Chromium 79 and any other legacy path that still has an active requirement. Verify `docker compose config` and `pnpm test:compose` exit zero.
- [x] 5.2 Run project-scoped teardown with `docker compose down --remove-orphans --volumes --rmi local`, not a global prune. Verify through an automated smoke that unrelated project containers, volumes, images, and networks are not addressed.
- [x] 5.3 Rebuild retained services and run `docker compose run --rm test`, `docker compose run --rm browser-test`, `docker compose run --rm e2e`, and every retained legacy service. Verify each exact documented command exits zero after teardown and rebuild.
- [x] 5.4 Verify the pinned Corepack and pnpm quick smoke on the Docker build and in the GitHub Actions workflow guard. Run `pnpm test:toolchain` and the CI workflow unit test; verify no `get.pnpm.io`, duplicate pnpm pin, floating Corepack install, or stale Docker bootstrap path remains.

## 6. References and Metrics

- [x] 6.1 Update `AGENTS.md`, `README.md`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, and `.impeccable/config.json` only where removed artifacts or supported commands made them stale. Verify `pnpm test:unit -- agents-guide design-docs interface-reference-contracts impeccable-detect` passes.
- [x] 6.2 Generate the after report and compare it with the before baseline. Verify that active scenario count does not decrease, no scenario is missing, no alias is stale, no unauthorized removal exists, and test-level metrics do not grow without new scenarios.
- [x] 6.3 Update workflow and package-script guards to contain only retained Docker commands. Verify `pnpm test:unit -- ci-workflow`, `pnpm test:toolchain`, and `docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:1.7.7` exit zero.

## 7. Integration Check

- [x] 7.1 Run `pnpm test`, `pnpm test:compose`, `pnpm test:toolchain`, `pnpm test:maintenance`, `pnpm exec astro check`, and `pnpm build`. Verify every command exits zero and the AAA and inventory guards cover the complete retained suite.
- [x] 7.2 Run `docker compose run --rm browser-test`, `docker compose run --rm e2e`, and every retained compatibility service. Verify accessibility and end-to-end suites execute only through Docker and all engines exit zero.
- [x] 7.3 Run `pnpm exec impeccable detect dist` and `pnpm exec openspec validate prune-obsolete-tests-and-docker-artifacts --strict`. Verify both exit zero.

## Workflow follow-up

- Archive this final cleanup only after the before/after inventory, full suite, Docker rebuild, CI guards, strict OpenSpec validation, and project-scoped teardown proof are green.
