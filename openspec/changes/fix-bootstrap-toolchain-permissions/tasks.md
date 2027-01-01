# Tasks

## 1. Red tests for the new bootstrap contracts

- [ ] 1.1 Add a shadowed-active-install fixture to `tests/unit/bootstrap-toolchain.test.ts` (PATH-first fake `corepack` of the wrong version laid out as a package under a writable directory) asserting the script exits 0, the package content is replaced by the verified archive, and activation still runs; verify the test fails against the current script (red) with `pnpm test:unit -- tests/unit/bootstrap-toolchain.test.ts`
- [ ] 1.2 Add a nothing-writable fixture (same layout, target directory non-writable, fake `sudo` that fails) asserting a non-zero exit, an error naming the unwritable path, and no installed files; verify the test fails against the current script (red) with the same command

## 2. Bootstrap script implementation

- [ ] 2.1 Implement active-Corepack detection and atomic in-place replacement per design D1/D3 (resolve `command -v corepack`, require `dist/corepack.js` layout, download to the temp dir, SHA-512 verify, swap); verify task 1.1 turns green while the existing pinned, missing, and integrity-mismatch fixtures stay green with `pnpm test:unit -- tests/unit/bootstrap-toolchain.test.ts`
- [ ] 2.2 Implement the destination fallback chain per design D2 (default prefix override → `sudo -n` for privileged steps only → actionable non-zero failure with no partial installation) and the relink rule for a non-package active path; verify task 1.2 turns green and the full bootstrap unit file passes with `pnpm test:unit -- tests/unit/bootstrap-toolchain.test.ts`

## 3. Integration verification

- [ ] 3.1 Run the whole unit level and verify every file passes with `pnpm test:unit`
- [ ] 3.2 Run the toolchain smoke and verify the host bootstrap re-run plus the test-image and browser-image pin assertions pass with `pnpm test:toolchain`
- [ ] 3.3 Run the integration level and the Compose smoke suite and verify both pass with `pnpm test:integration` and `pnpm test:compose`
- [ ] 3.4 Re-read the bootstrap statements in `README.md` and `AGENTS.md` and verify none contradicts the new install-target behavior (no stale claim that the pin always lands in `/usr/local/lib/corepack`)

## Workflow follow-up

- Push the completed change to `origin/dev` and `origin/main` and confirm the `toolchain-smoke`, `unit-integration`, and `compose` CI jobs pass — the original failure proof for this change.
- Archive the change after the project's review requirements are satisfied.
