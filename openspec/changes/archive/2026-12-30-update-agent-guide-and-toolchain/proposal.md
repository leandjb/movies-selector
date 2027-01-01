# Proposal

## Why

An exploration session approved a ten-change interface program for PC, TV, and mobile. `AGENTS.md` still declares the archived five-change sequence. It also requires every reference document to be updated before any behavior work. The owner chose the opposite rule: each change corrects its own stale definitions together with the code and tests that satisfy them.

The test and toolchain contracts are also weaker than they look:

- **AAA is not a fast CI gate.** The Arrange-Act-Assert guard exists (`tests/unit/aaa-structure.test.ts`), but it runs only inside the full unit level.
- **End-to-end and browser suites can run outside Docker.** Nothing stops `pnpm test:e2e` or `pnpm test:a11y` from running on the host.
- **CI does not use the local Compose services.** The CI `a11y` and `e2e` jobs run inside the Playwright container but install a second Node runtime with `actions/setup-node`.
- **pnpm is bootstrapped four different ways:**
  - Node's bundled Corepack in CI (`corepack enable`);
  - `corepack prepare` on the floating `node:24-bookworm-slim` tag in the Dockerfile;
  - `curl get.pnpm.io` with a hard-coded `PNPM_VERSION=12.30.1`, repeated in five Compose services;
  - nothing at all in the Playwright image, which ships Node 26.15.0 without Corepack.

  Observed versions: the host has Node 24.21.0 with Corepack 0.37.0. The Corepack version is not pinned anywhere.

## What Changes

- Rewrite the change-order section of `AGENTS.md`:
  - declare the new ten-change dependency order;
  - require every change to reconcile its own `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, and `README.md` statements before it is archived.
- State in `AGENTS.md` that every test file at every level MUST follow Arrange-Act-Assert. The levels are unit, integration, accessibility, end-to-end, live smoke, Compose smoke, and toolchain smoke.
- State in `AGENTS.md` and `README.md` that accessibility, end-to-end, live-smoke, and fixture-recording suites MUST run only through Docker Compose. Their test setup SHALL refuse to start outside the project's containers and SHALL print the Compose command to use instead.
- Pin the toolchain from one committed source:
  - an exact Node 24 version in `.node-version`;
  - an exact Corepack version with its SHA-512 integrity value;
  - the pnpm version from `package.json` `packageManager`.

  Every environment SHALL bootstrap pnpm through one script that installs the pinned Corepack when it is missing or reports another version. This covers the Node image, the Playwright-derived images, and the CI host jobs. The script SHALL NOT use `npm` or `npx`.
- **BREAKING (contributor workflow):** remove the hard-coded `curl get.pnpm.io` bootstrap from Compose. Browser services use one prebuilt browser-toolchain image derived from the pinned Playwright image.
- Run the CI accessibility and end-to-end jobs through the same Compose services as local runs.
- Add a fast `toolchain` smoke level and a first CI job that verifies three cases:
  1. every test file passes the AAA guard;
  2. the Docker-only guards reject a host run;
  3. the pinned Corepack and pnpm versions are reported in the host bootstrap, the `test` image, and the browser image.
- Require that the in-flight change `verify-critical-journeys-e2e` is archived before this change applies.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `agent-guidelines`: the change order and the reference-reconciliation rule change. New guide rules cover AAA at every level, Docker-only browser and end-to-end execution, and the pinned package-manager bootstrap.
- `dev-environment`: the toolchain pin covers an exact Node version and a pinned Corepack. Browser services use a derived browser-toolchain image. Browser and end-to-end suites refuse host execution, and a toolchain smoke level gates CI.

## Impact

- Documentation: `AGENTS.md`, `README.md`.
- Toolchain: `.node-version` (new), `scripts/toolchain.env` (new), `scripts/bootstrap-toolchain.sh` (new), `Dockerfile`, `compose.yaml`, `package.json` scripts.
- CI: `.github/workflows/ci.yml`, `.github/workflows/live-smoke.yml`.
- Tests and guards:
  - `tests/toolchain/` (new level) and a `toolchain` project in `vitest.config.ts`;
  - global setup guards in `tests/a11y/setup.ts`, `tests/e2e/setup.ts`, and the `e2e-live` project;
  - updates to `tests/unit/interface-reference-contracts.test.ts`, `tests/unit/agents-guide.test.ts`, `tests/unit/ci-workflow.test.ts`, and `tests/compose/compose.smoke.test.ts`.
- No application runtime behavior changes.
