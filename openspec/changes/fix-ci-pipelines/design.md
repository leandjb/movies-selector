# Design

## Context

`scripts/bootstrap-toolchain.sh` resolves the active Corepack, compares it to the pin in `scripts/toolchain.env`, and on mismatch downloads the release archive, verifies its SHA-512, installs it into `COREPACK_INSTALL_DIR` (default `/usr/local/lib/corepack`), links it into `COREPACK_BIN_DIR`, then runs `corepack enable` and `corepack prepare --activate`. See proposal.md for why this fails on runners.

Two facts about the runner break that shape:

1. `actions/setup-node` puts the Node tool-cache `bin` first on PATH and Node 24.21.0 bundles Corepack 0.36.0, so the mismatch branch always runs, into root-owned `/usr/local/lib`.
2. `corepack enable` only creates the `pnpm`/`yarn` shims next to the PATH-resolved `corepack`; it never relinks `corepack` itself. Fixing only the write would leave `corepack --version` at 0.36.0 and the toolchain smoke would still fail.

Constraints: the toolchain smoke spawns the script and then asserts PATH-resolved versions; Docker images run the script as root; existing unit fixtures inject `COREPACK_INSTALL_DIR` and `COREPACK_BIN_DIR`; `npm` and `npx` are forbidden; the archive stays SHA-512-verified.

Live smoke logs are not readable without credentials (`gh` is not installed and the job logs API returns 403). The live smoke root cause is therefore unconfirmed and is handled as a diagnosis step, not a designed fix.

## Goals / Non-Goals

**Goals:**

- The three failing host jobs pass with no edits to workflows, Dockerfiles, or package scripts.
- After any successful run, PATH-resolved `corepack` reports the pin in every environment (runner, local, images).
- No privileged write on runners; `sudo -n` only as a non-interactive fallback.
- Live smoke failures become attributable from job output alone.

**Non-Goals:**

- Changing pinned Corepack, pnpm, or Node versions.
- Replacing `actions/setup-node` or containerizing the host jobs.
- Windows support (the script is POSIX `sh`).
- Making live smoke blocking, or hiding genuine external-service outages.

## Decisions

### D1: Replace the active Corepack package in place

On mismatch, resolve `command -v corepack` to its real path, recognize the package layout (`.../corepack/dist/corepack.js`), and swap that package directory with the verified archive contents.

The standard shim (`bin/corepack -> ../lib/node_modules/corepack/dist/corepack.js`) is a relative symlink that keeps resolving after the swap, so PATH-resolved `corepack` becomes the pin with no PATH surgery and no sudo; the tool-cache is owned by the runner user. It also removes today's duplicate install in images (`/usr/local/lib/node_modules/corepack` plus `/usr/local/lib/corepack`).

Alternatives:

- **Fixed prefix plus `sudo mv` and relink the active shim**: works on runners but makes CI depend on sudo and writes two locations.
- **User prefix plus `GITHUB_PATH`**: needs workflow edits, and the smoke test's spawned child cannot observe a PATH changed elsewhere.
- **Lower the pin to 0.36.0**: moves the failure to developer machines that have 0.37.0 active.

### D2: Destination fallback chain

1. Active installation with detectable package layout and writable parent: replace in place.
2. Otherwise the default prefix (`COREPACK_INSTALL_DIR`, else `/usr/local/lib/corepack`) when writable, relinking the PATH-resolved shim when its directory allows.
3. Otherwise `sudo -n` for exactly the privileged steps; a password prompt would hang CI and spawned tests.
4. Otherwise exit non-zero naming the unwritable path and the recovery command, with no partial installation.

A missing active Corepack enters at step 2. An active path without package layout is relink-only: install via 2 or 3, relink that path, and fail under step 4 if the relink is impossible, rather than report success while PATH resolves another version.

### D3: Atomic replacement

Download, extract, and verify inside the existing `mktemp` directory (cleaned by the existing trap). Only then swap: move the old package aside, move the new one in, remove the old. A failure before the swap leaves the previous installation untouched; a failure during it is rolled back.

### D4: Activation unchanged

After a successful install the script keeps running `corepack enable` and `corepack prepare --activate` from the pinned installation, which preserves the pnpm assertions in the toolchain smoke.

### D5: Tests follow the existing fixture style

Extend `tests/unit/bootstrap-toolchain.test.ts`, red first, with a shadowed-active-install fixture (runner shape: PATH-first wrong-version `corepack` laid out as a package in a writable directory) and a nothing-writable fixture (non-writable target plus a fake failing `sudo`). The three existing fixtures stay unchanged.

### D6: Fix-forward on the exposed jobs

`toolchain-smoke`, `unit-integration`, and `compose` have not run past bootstrap since `df441cc`, so other failures may be hidden behind the first one. After D1 to D5 the three jobs are re-run and any new failure is fixed in this change, with a test first per the repository's TDD rule.

### D7: Live smoke diagnosed before changed

Order: (a) obtain a readable log of a failed run from the maintainer (`gh run view <id> --log-failed`); (b) after D6, let Pages redeploy and re-run; (c) classify the cause as a smoke or site defect (fix it), a rate limit or outage of a real service (report it, keep non-blocking), or a stale site (resolved by the redeploy). Independently of the cause, the live smoke wraps journey failures so the output names journey, engine, and underlying error (including HTTP status), because the current assertions surface a bare timeout or status message.

Alternatives: authenticating the Gist request with `GITHUB_TOKEN` to raise the rate limit. This is deferred: the spec limits live smoke to public, unauthenticated requests, and it is only warranted if the diagnosis shows rate limiting, which would then need its own spec change.

## Risks / Trade-offs

- [Replacing the tool-cache install surprises `setup-node`] → runner VMs are ephemeral; locally, replacement happens only when versions already mismatch, which is the script's documented job.
- [Layout assumptions fail on exotic installs] → detection requires `dist/corepack.js` under the resolved package root; anything else falls through to the actionable failure in D2 step 4.
- [A fake `sudo` in unit tests could mask real escalation] → unit tests assert exit status, messages, and files only; the three CI jobs are the integration proof.
- [`rm -rf` on a wrongly resolved path] → the swap targets only a directory verified to contain a Corepack package layout.
- [Live smoke cause stays unknown] → diagnostics in D7 make the next red run attributable; the change does not claim a live smoke fix without evidence.
- [More hidden failures after D1] → D6 bounds this by re-running and fixing forward; tasks are grouped so each fix carries its own test.

## Migration Plan

Land the bootstrap fix and its unit tests first and push; watch the three host jobs. Fix any exposed failures, confirm `build` and `deploy` run on `main`, then run the live smoke (manual dispatch) against the refreshed site. Rollback of any step is a plain revert; there is no state or data migration.

## Live smoke diagnosis (recorded during apply)

A local `docker compose run --rm e2e-live` (chromium) against the published site failed in `Core journeys pass live` waiting for `#winner-title` (30 s locator timeout). The published HTML still serves the old winner markup (`winner-hero`, `winner-rows`, `winner-modal-title`) and has no `#winner-title`, which `src/components/WinnerModal.astro` defines. The live Gist check and the request-volume check pass, so the GitHub Gist request is not failing.

Classification: **stale site**. CI has been red since `df441cc`, so `build` and `deploy` have not run and Pages still serves the pre-redesign build. The smoke and the site source agree with each other; no smoke or site defect applies. The redeploy after D1 to D6 is the fix, and task 3.4 confirms it with a post-redeploy run.
