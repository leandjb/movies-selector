# Tasks

## 1. Preconditions

- [x] 1.1 Confirm that `verify-critical-journeys-e2e` is archived. Verify that `pnpm exec openspec list --json` no longer lists it and that `openspec/changes/archive/` contains a directory ending in `-verify-critical-journeys-e2e`.
- [x] 1.2 Validate this change. Verify that `pnpm exec openspec validate update-agent-guide-and-toolchain --strict` exits zero.

## 2. Contributor Guide (red, then green)

- [x] 2.1 Rewrite the sequence test in `tests/unit/interface-reference-contracts.test.ts`. It SHALL assert that the ten change names from design D1 appear in `AGENTS.md` in order, with `prune-obsolete-tests-and-docker-artifacts` last. Verify that `pnpm test:unit -- interface-reference-contracts` fails against the current guide.
- [x] 2.2 Add `tests/unit/agents-guide.test.ts` cases for the remaining guide rules, each laid out as Arrange-Act-Assert:
  - every test level is named with Arrange, Act, and Assert;
  - Docker-only suites name their `docker compose run --rm` commands, with no host command presented as supported;
  - the toolchain rule names `.node-version`, `scripts/toolchain.env`, `scripts/bootstrap-toolchain.sh`, and forbids `npm` and `npx`;
  - per-change reference reconciliation is stated.

  Verify that `pnpm test:unit -- agents-guide` fails.
- [x] 2.3 Update `AGENTS.md`:
  - replace the five-change sequence with the ten-change order;
  - state per-change reference reconciliation;
  - list the test levels under Test-Driven Development;
  - add the Docker-only and toolchain rules;
  - change `pnpm test` to unit plus integration.

  Verify that `pnpm test:unit -- interface-reference-contracts agents-guide` passes.
- [x] 2.4 Update `README.md` commands to match the guide (Docker-only suites, `pnpm test:toolchain`, the bootstrap script). Verify that the existing README guard cases in `pnpm test:unit -- agents-guide` pass.

## 3. Toolchain Pins (red, then green)

- [x] 3.1 Add `tests/unit/toolchain-pins.test.ts` (Arrange-Act-Assert). It SHALL assert:
  - `.node-version` holds an exact `24.x.y`;
  - every Dockerfile `FROM node:` tag equals it;
  - `scripts/toolchain.env` defines `COREPACK_VERSION` and a `sha512-` `COREPACK_SHA512`;
  - no file in `compose.yaml`, `Dockerfile`, or `.github/workflows/*.yml` contains `get.pnpm.io`, `PNPM_VERSION`, or a pnpm version literal;
  - no tracked script invokes `npm` or `npx`.

  Verify that `pnpm test:unit -- toolchain-pins` fails.
- [x] 3.2 Add `.node-version` (`24.21.0`) and `scripts/toolchain.env` with `COREPACK_VERSION=0.37.0` and the registry's published integrity for that version. Fetch the integrity with `curl -fsSL https://registry.npmjs.org/corepack/0.37.0` and parse it with Node (no `npm` CLI). Verify that the recorded value equals the fetched `dist.integrity` in an automated assertion inside the test from 3.1.
- [x] 3.3 Implement `scripts/bootstrap-toolchain.sh` per design D3. Add `tests/unit/bootstrap-toolchain.test.ts`. It runs the script against a fake `corepack` on `PATH` and a fake download for three cases: already pinned (no download), missing (install and activate), and integrity mismatch (non-zero exit, no activation). Verify that `pnpm test:unit -- bootstrap-toolchain toolchain-pins` passes.

## 4. Docker and Compose

- [x] 4.1 Update the Compose smoke assertions in `tests/compose/compose.smoke.test.ts`:
  - the `test` service reports the `.node-version` Node, the pinned Corepack, and the `packageManager` pnpm;
  - the `browser-test` service image is built from a stage `FROM mcr.microsoft.com/playwright:v1.66.0-noble` and reports the same Corepack and pnpm.

  Verify that the updated case fails under `pnpm test:compose`.
- [x] 4.2 Update the `Dockerfile`:
  - pin `FROM node:24.21.0-bookworm-slim`;
  - replace `corepack enable && corepack prepare --activate` with the bootstrap script;
  - add the `browser-toolchain` stage `FROM mcr.microsoft.com/playwright:v1.66.0-noble` running the bootstrap;
  - run the bootstrap in `e2e-legacy`;
  - set `ENV SHORTLIST_CONTAINER=1` in every project stage.

  Verify that `docker compose build test browser-test e2e-legacy` succeeds.
- [x] 4.3 Update `compose.yaml`:
  - `browser-test`, `e2e`, and `e2e-record` use the built `browser-toolchain` image;
  - remove every `curl get.pnpm.io` command and `PNPM_VERSION`;
  - keep `pnpm install --frozen-lockfile` against the existing node_modules volumes.

  Verify that `pnpm test:compose` and `pnpm test:unit -- toolchain-pins` pass.

## 5. Docker-Only Guards (red, then green)

- [x] 5.1 Add `tests/unit/container-guard.test.ts` (Arrange-Act-Assert) for `tests/support/container.ts`. It SHALL assert that the guard throws without `SHORTLIST_CONTAINER=1`, that the message names the service-specific Compose command, and that it passes with the marker. Verify that it fails before the support module exists.
- [x] 5.2 Implement `tests/support/container.ts` and call it from the global setups of `a11y`, `e2e`, `e2e-live`, and the fixture-recording path. Change the `test` script in `package.json` to unit plus integration. Verify two things: `pnpm test:unit -- container-guard` passes, and `SHORTLIST_CONTAINER= pnpm test:e2e` exits non-zero with `docker compose run --rm e2e` in its output.

## 6. Toolchain Smoke Level and CI

- [x] 6.1 Add the `toolchain` project to `vitest.config.ts` and the `test:toolchain` script. Add `tests/toolchain/toolchain.smoke.test.ts` (Arrange-Act-Assert) covering the three checks in design D6. Verify that `pnpm test:toolchain` passes on a Docker-capable host.
- [x] 6.2 Extend `tests/unit/ci-workflow.test.ts` (Arrange-Act-Assert). It SHALL assert:
  - a `toolchain-smoke` job runs `pnpm test:toolchain` on a bare runner;
  - build and deploy need it;
  - the `a11y` and `e2e` jobs run `docker compose run --rm browser-test` and `docker compose run --rm e2e`, without `container:` or a second `setup-node`;
  - host jobs use `node-version-file: .node-version` and the bootstrap script.

  Verify that it fails.
- [x] 6.3 Update `.github/workflows/ci.yml` and `.github/workflows/live-smoke.yml` to satisfy 6.2. Verify that `pnpm test:unit -- ci-workflow` passes and that `docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:1.7.7` exits zero.

## 7. Integration Check

- [x] 7.1 Run the full proof:
  - `pnpm test`;
  - `pnpm test:toolchain`;
  - `pnpm test:compose`;
  - `docker compose run --rm browser-test`;
  - `docker compose run --rm e2e`;
  - `docker compose run --rm e2e-legacy`.

  Verify that every command exits zero.

## Workflow follow-up

- Archive the change once CI is green, then start `polish-board-controls`.
