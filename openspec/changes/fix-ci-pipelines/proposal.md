# Proposal

## Why

Every push to `main` since `df441cc` fails CI. The `toolchain-smoke`, `unit-integration`, and `compose` jobs die on their first command: `scripts/bootstrap-toolchain.sh` tries to install the pinned Corepack 0.37.0 into `/usr/local/lib/corepack`, which is root-owned on GitHub runners, and exits with `Permission denied` before any test runs. The runner's Node 24.21.0 bundles Corepack 0.36.0, so the install path always triggers there; machines that already have 0.37.0 active (local development, the Docker images) skip it, which hid the defect until CI.

Because `build` and `deploy` need those jobs, GitHub Pages has not been updated since `522a86b`. The scheduled `Live smoke` also fails in all four engines, but its logs are not readable without credentials, so its cause is unconfirmed: it passed on 2026-12-31 and failed on 2026-12-30 and 2027-01-01, which points to an intermittent external cause or to the stale published site. Its post-deploy trigger is skipped while CI is red.

## What Changes

- The bootstrap script installs the pinned Corepack into the active Corepack installation when one exists and its location is writable, so the PATH-resolved `corepack` reports the pinned version afterwards without privileged writes or PATH changes.
- The script keeps a default-prefix path with non-interactive `sudo -n` escalation for hosts with no active Corepack, and fails with an actionable message and no partial installation when nothing is writable.
- Unit coverage gains fixtures for a PATH-shadowed active Corepack (the runner shape) and for an unwritable-everywhere host.
- The three CI jobs are re-run after the fix; any further failure they reveal (they have not executed past bootstrap since `df441cc`) is fixed in this change.
- The live smoke failure is diagnosed from a readable job log first. The live smoke output then names the failing journey, engine, and underlying error so a red run is attributable without credentials or reruns. A confirmed root cause is fixed here only when it is a defect in the smoke or the site; an external-service cause is handled within the existing non-blocking contract.
- No change to pinned versions, Dockerfiles, or package scripts. Workflow edits are limited to what diagnostics or a confirmed live smoke cause require.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `dev-environment`: adds requirements beside `Package manager bootstrap is single-sourced` (unchanged): the bootstrap script succeeds unprivileged over a writable active Corepack and leaves the PATH-resolved Corepack at the pin; an unwritable host fails with an actionable message and no partial install.
- `e2e-verification`: adds a requirement that a failed live smoke run identifies journey, engine, and cause in its output, within the existing non-blocking behavior.

## Impact

- `scripts/bootstrap-toolchain.sh` — install-target resolution, atomic swap, failure handling; `COREPACK_INSTALL_DIR` and `COREPACK_BIN_DIR` overrides keep working.
- `tests/unit/bootstrap-toolchain.test.ts` — new fixtures; the three existing ones stay unchanged.
- `tests/e2e-live/` and possibly `.github/workflows/live-smoke.yml` — failure diagnostics, and a fix if the diagnosis finds a defect.
- CI — `toolchain-smoke`, `unit-integration`, `compose` recover; `build` and `deploy` resume on `main`; `a11y`, `e2e`, `e2e-legacy` are unaffected.
- Docker images (`node:24.21.0-bookworm-slim`, Playwright base) — same observable result: root build, pinned Corepack active, smoke version assertions green.
