# Proposal

## Why

The project's toolchain (Node 24, pnpm 12 via `packageManager`, jsdom, the impeccable detector binary) is installed by hand on each machine, while CI runs inside `node:24-bookworm-slim`. The local and CI environments can drift, and there is no production-like way to serve the page locally. The upcoming Astro + Vitest migration adds a build step and a real-browser accessibility suite, which raises the cost of that drift. A Docker Compose environment gives every contributor and agent the same reproducible commands before the migration starts. The site stays hosted on GitHub Pages; Compose is a development, test, and preview environment only.

## What Changes

- Add a multi-stage `Dockerfile` with a pinned Node 24 + pnpm toolchain stage, a dependency stage installed from the frozen lockfile, a test stage, and an unprivileged static web-server runtime stage.
- Add `compose.yaml` with three services, named so the migration change can retarget them without renaming:
  - `dev`: serves the working tree with live bind mounts for local development;
  - `test`: runs the full automated suite in the pinned toolchain and exits with its status;
  - `preview`: serves an immutable, production-like image of the site with a health check.
- Add `.dockerignore` so local `node_modules`, `.git`, and local agent tooling never enter the build context.
- Add an automated Compose smoke suite (`pnpm test:compose`) that builds the stack, asserts the services behave as specified, and tears the stack down. The suite is excluded from the default `pnpm test` run, because the CI test container has no Docker daemon.
- Add a `compose` job to the GitHub Actions workflow that runs the smoke suite on a Docker-capable runner.
- Document the Compose commands in `README.md` and `AGENTS.md`.

## Capabilities

### New Capabilities

- `dev-environment`: The reproducible containerized environment contract: which services exist, what each one guarantees (test exit status, served content, health, isolation from host dependencies), and how it is verified in CI.

### Modified Capabilities

(None. Page behavior is unchanged.)

## Impact

- **New files**: `Dockerfile`, `compose.yaml`, `.dockerignore`, `tests/compose/compose.smoke.test.js`.
- **Modified files**: `package.json` (`test:compose` script, Jest ignore pattern for `tests/compose/`), `.github/workflows/tests.yml` (new `compose` job), `README.md`, `AGENTS.md` (Commands section).
- **Dependencies**: none added to the app; contributors need Docker Engine with Compose v2.
- **Depends on**: `add-agents-guide` (this change updates the guide's Commands section and MUST keep its guard test green).
- **Hosting**: unchanged; GitHub Pages remains the only production target.
