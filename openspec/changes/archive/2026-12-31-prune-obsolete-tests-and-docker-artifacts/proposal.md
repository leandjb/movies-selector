# Proposal

## Why

The approved interface, toolchain, and verification changes replace several older selectors, assertions, Compose bootstrap paths, and test-level assumptions. A final evidence-driven cleanup is needed after every predecessor is green so obsolete or discontinued coverage and repository Docker artifacts can be removed without reducing normative scenario coverage or deleting a still-required compatibility path.

## What Changes

- Build one requirement-to-test inventory across unit, integration, accessibility, regression assertions, Compose smoke, toolchain smoke, end-to-end, and live-smoke tests before any removal.
- Remove or consolidate an obsolete component, test, helper, fixture, project configuration, script, or Docker artifact only when the inventory identifies the superseding requirement and retained automated proof for the same externally observable behavior.
- Require every retained or rewritten test at every level to contain ordered `// Arrange`, `// Act`, and `// Assert` comments.
- Remove unused repository-local Docker services, stages, images, volumes, containers, networks, temporary build data, and legacy compatibility artifacts only after a usage audit proves that no active specification, workflow, or published command depends on them.
- Use project-scoped Docker cleanup only. Global destructive commands such as `docker system prune` SHALL NOT be introduced.
- Preserve the required Chromium 79 and other legacy compatibility paths while an active specification or test matrix still requires them. A superseding OpenSpec change MUST remove that requirement before cleanup may delete the implementation.
- **BREAKING (maintenance contract):** removed tests and Docker commands SHALL no longer be treated as supported; replacement coverage and commands MUST be documented in the inventory and references.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `test-maintenance`: cleanup SHALL inventory every automated level, prove replacement coverage, preserve AAA structure, and prevent runtime-only regressions.
- `dev-environment`: the Docker configuration SHALL contain only required project-scoped services, stages, volumes, images, and networks, and project cleanup SHALL be reproducible without global pruning.
- `agent-guidelines`: final cleanup SHALL run only after all predecessor changes and SHALL be the exclusive place for removing superseded tests and Docker artifacts.

## Impact

- Test infrastructure: `tests/` by level, `tests/maintenance/*.json`, `scripts/test-maintenance.mjs`, Vitest projects, and test aliases or placements used by the inventory.
- Docker: `Dockerfile`, `compose.yaml`, `.dockerignore`, repository Docker helper scripts, workflow commands, and project-scoped Compose teardown.
- CI and references: `.github/workflows/`, `AGENTS.md`, `README.md`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, and `.impeccable/config.json` where a removed artifact or obsolete command is still documented.
- Production source: no runtime behavior change is authorized. Any defect or superseded requirement discovered by cleanup SHALL be returned to an earlier applicable change or tracked in a separate proposal.
- Verification: unit, integration, accessibility, Compose smoke, toolchain smoke, end-to-end, live-smoke contract, type-check, build, Impeccable, and strict OpenSpec gates.
