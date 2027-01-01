# Proposal

## Why

The `toolchain-smoke`, `unit-integration`, and `compose` CI jobs fail on their first command: `scripts/bootstrap-toolchain.sh` installs the pinned Corepack into `/usr/local/lib/corepack`, which is root-owned on standard GitHub runners, so the unprivileged run dies with `Permission denied` before any test executes. The runner's Node 24.21.0 bundles Corepack 0.36.0 while the pin is 0.37.0, so the install path always triggers there; machines that already have 0.37.0 active (like local development) skip it, which is why the failure stayed invisible until CI.

## What Changes

- The bootstrap script installs the pinned Corepack into the active Corepack installation when one exists and its location is writable, so the PATH-resolved `corepack` reports the pinned version afterwards without privileged writes or PATH changes.
- The script keeps a default-prefix path with passwordless-sudo escalation for hosts that have no active Corepack, and fails with an actionable message when nothing is writable instead of leaving a partial installation.
- Unit coverage gains fixtures for the unwritable-target case and for a PATH-shadowed active Corepack, the exact CI runner shape.
- No changes to CI workflows, Dockerfiles, package scripts, or the pinned versions themselves.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `dev-environment`: adds two requirements beside `Package manager bootstrap is single-sourced` (which stays unchanged): the script must succeed unprivileged over a writable active installation and leave the PATH-resolved Corepack at the pin, and an unwritable-everywhere host must fail with an actionable message and no partial install.

## Impact

- `scripts/bootstrap-toolchain.sh` — install-target resolution and failure handling; the `COREPACK_INSTALL_DIR`/`COREPACK_BIN_DIR` overrides keep working for tests and default-prefix installs.
- `tests/unit/bootstrap-toolchain.test.ts` — new fixtures for shadowed and unwritable scenarios.
- CI — `toolchain-smoke`, `unit-integration`, and `compose` jobs recover with no workflow edits; `a11y`, `e2e`, and `e2e-legacy` are unaffected.
- Docker images (`node:24.21.0-bookworm-slim`, Playwright base) — same observable result as today: root build, active Corepack under `/usr/local`, version assertions in the toolchain smoke stay green.
