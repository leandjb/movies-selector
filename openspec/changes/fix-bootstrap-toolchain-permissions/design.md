# Design

## Context

`scripts/bootstrap-toolchain.sh` currently resolves the active Corepack, compares it to the pin in `scripts/toolchain.env`, and on mismatch downloads the release archive, verifies its SHA-512, and installs it to a fixed prefix (`COREPACK_INSTALL_DIR`, default `/usr/local/lib/corepack`), symlinking `COREPACK_BIN_DIR` (default `/usr/local/bin`) before running `corepack enable` and `corepack prepare --activate`.

Two facts about the CI runner break that shape (see proposal.md for motivation):

1. `actions/setup-node` puts Node's tool-cache `bin` first on PATH, and Node 24.21.0 bundles Corepack 0.36.0, so the version check always mismatches and the install path always runs — into root-owned `/usr/local/lib`.
2. `corepack enable` only creates the `pnpm`/`yarn` shims next to `dirname(which corepack)`; it never relinks the `corepack` binary itself. So even with the write fixed, the PATH-resolved `corepack --version` would still report 0.36.0, and the toolchain smoke assertion would still fail.

Constraints that shape the solution: the toolchain smoke spawns the script and then asserts PATH-resolved versions; Docker images run the script as root under `/usr/local`; existing unit fixtures inject `COREPACK_INSTALL_DIR`/`COREPACK_BIN_DIR`; `npm`/`npx` are forbidden; the archive must stay SHA-512-verified.

## Goals / Non-Goals

**Goals:**

- The three failing CI jobs pass with no workflow, Dockerfile, or package-script edits.
- After any successful run, the Corepack resolved through the caller's PATH reports the pinned version in every environment (runner, local host, images).
- No privileged write on CI runners; passwordless `sudo` only as a fallback, never interactive.
- Existing env overrides and the three current unit fixtures keep their meaning.

**Non-Goals:**

- Changing the pinned Corepack/pnpm/Node versions or the pin policy.
- Replacing `actions/setup-node`, containerizing the host jobs, or altering the toolchain smoke's assertions.
- Windows support (the script is POSIX `sh`).
- Modifying `corepack enable` / `prepare --activate` semantics.

## Decisions

### D1: Install into the active Corepack installation, not a fixed prefix

On mismatch, resolve `command -v corepack` to its real path, recognize the package layout (`.../corepack/dist/corepack.js`), and replace that package directory in place with the verified archive.

Why this wins: the standard shim (`bin/corepack -> ../lib/node_modules/corepack/dist/corepack.js`, a relative symlink) keeps resolving to the same relative path after the swap, so the PATH-resolved version becomes the pin with **zero PATH surgery and zero sudo** — the tool-cache directory is owned by the runner user. It also removes today's duplicate-install quirk (images end up with both `/usr/local/lib/node_modules/corepack` and `/usr/local/lib/corepack`).

Alternatives considered:

- **Keep the fixed prefix + `sudo mv` + relink the active shim**: works on runners (passwordless sudo) but makes CI depend on sudo, writes two locations, and needs sudo for the `ln` as well.
- **User prefix (`~/.local`) + `GITHUB_PATH`**: requires workflow edits, and the smoke test's `spawnSync` cannot observe a PATH mutated in its own child — the test contract would have to change.
- **Lower the pin to the bundled 0.36.0**: the install path would then trigger on local hosts with 0.37.0 active, moving the failure to developers instead of removing it.

### D2: Fallback chain for install destination

1. Active installation with detectable package layout and writable parent → replace in place (D1).
2. Otherwise the default prefix (`COREPACK_INSTALL_DIR` override, else `/usr/local/lib/corepack`) when writable, installing there and relinking the PATH-resolved shim when its directory allows it.
3. Otherwise `sudo -n` (non-interactive) for exactly the privileged steps — runners have passwordless sudo; a password prompt would hang CI and spawned tests.
4. Otherwise exit non-zero naming the unwritable path and the recovery command, with no partial installation.

A missing active Corepack (future Node without a bundled copy) enters the same chain at step 2. If the active path exists but has no detectable package layout, the script treats it as relink-only: install via 2/3, then relink that path; if the relink is also impossible, it fails under step 4 rather than report success while PATH still resolves a wrong version.

### D3: Atomic replacement

Download and extract into the existing `mktemp` directory (cleaned by the existing trap), verify SHA-512 first, then swap: move the old package aside, move the new one in, remove the old. Any failure before the swap leaves the previous installation untouched; any failure during the swap is cleaned up, so no half-written package remains in a target location.

### D4: Activation stays as-is

After a successful install the script keeps running `corepack enable` and `corepack prepare --activate` from the newly installed Corepack (current behavior). `enable` resolves its shim directory via `which corepack` and, with the package now pinned, the `pnpm`/`yarn` shims it writes point at the pinned dist — preserving the smoke test's pnpm assertions.

### D5: Tests follow the existing fixture style

Extend `tests/unit/bootstrap-toolchain.test.ts` with two fixtures, red first:

- **Shadowed active install** (the runner shape): a fake PATH-first `corepack` of the wrong version laid out as a package under a writable directory; assert exit 0, the package content replaced with the verified archive, and no download skipped.
- **Nothing writable**: the same layout with the target directory made non-writable and a fake `sudo` that fails (simulating no passwordless sudo); assert a non-zero exit, an error naming the path, and no installed files.

The existing three fixtures (pinned / missing / integrity-mismatch) must stay green unchanged — they pin today's contract.

## Risks / Trade-offs

- [Replacing the tool-cache install surprises `setup-node`] → runner VMs are ephemeral; on local hosts replacement only happens when versions already mismatch, which is the script's documented job.
- [Relative-symlink or layout assumptions fail on exotic installs] → detection requires `dist/corepack.js` under the resolved package root; anything else falls through to D2 step 4's actionable failure instead of a silent wrong version.
- [`sudo -n` availability differs across developer machines] → covered by the spec'd error scenario; hosts with the pin active never reach the chain.
- [A fake `sudo` in unit tests could mask real escalation] → unit tests assert exit status, messages, and installed files only; the three CI jobs are the integration proof.
- [`rm -rf` on a wrongly resolved path] → the swap only ever targets a directory verified to contain a Corepack package layout, and the default prefix remains overridable for tests.

## Migration Plan

Ship as one commit touching the script and its unit tests; CI reruns the three jobs on push. Rollback is a plain revert — the script is self-contained and images rebuild it from the Dockerfile `COPY`. No state, data, or feature-flag migration.

## Open Questions

None. The destination chain (D2) and the test shapes (D5) are fully determined by the specs; remaining detail is line-level implementation.
