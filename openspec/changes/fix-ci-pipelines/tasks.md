# Tasks

## 1. Bootstrap script unprivileged install

- [x] 1.1 Add the shadowed-active-install fixture to `tests/unit/bootstrap-toolchain.test.ts` and run `pnpm test:unit -- bootstrap-toolchain` to observe it fail
- [x] 1.2 Add the nothing-writable fixture (non-writable target, failing fake `sudo`) and the no-package-layout fixture; observe both fail
- [x] 1.3 Implement active-installation detection and atomic in-place replacement in `scripts/bootstrap-toolchain.sh` (D1, D3); verify the shadowed fixture passes
- [x] 1.4 Implement the fallback chain with `sudo -n` and the actionable failure message (D2); verify the nothing-writable and no-layout fixtures pass and the three existing fixtures stay green
- [x] 1.5 Run `pnpm test:toolchain` and `docker compose run --rm test` to verify the pinned versions still report correctly locally and in the images

## 2. Host CI jobs recover

- [x] 2.1 Push and verify through the public Actions API that `toolchain-smoke`, `unit-integration`, and `compose` pass their bootstrap step
- [x] 2.2 For each further failure the three jobs expose, add a failing test first, fix it, and verify the job is green; record each in this file
  - Result: CI run 53176631606 on `dev` (f48793f) passed every job, including `toolchain-smoke`, `unit-integration`, and `compose`. No further failures were exposed, so no extra fixes were needed.
- [x] 2.3 Verify `build` and `deploy` run on `main` and that the published site's deployment SHA matches the pushed commit
  - Result: CI run 53177647599 on `main` (f76249e) passed every job including `build` and `deploy`; the Pages deployment SHA is f76249e and the site serves `#winner-title`.

## 3. Live smoke diagnostics

- [x] 3.1 Obtain the failed-run log for a live smoke job and record the classified cause (defect, real-service limit or outage, stale site) in design.md
- [x] 3.2 Add a test that a failed journey output names journey, engine, and underlying error including HTTP status, observe it fail, then implement the reporting in `tests/e2e-live/` and verify it passes
- [x] 3.3 If 3.1 finds a defect in the smoke or the site, add a failing test, fix it, and verify it; otherwise record that no fix applies
- [ ] 3.4 Run `docker compose run --rm e2e-live` and dispatch the `Live smoke` workflow; verify the job output meets the attribution requirement and a run after the redeploy passes or fails with a named cause
  - Partial result: Live smoke run 53178318212 (after the redeploy) passed in chromium, firefox, and webkit, confirming the stale-site cause. `chromium79` failed in CI but passes locally against the same site (`E2E_ENGINES=chromium79 docker compose run --rm e2e-live`); its job log is not readable without credentials, so its cause is still unnamed. Needs `gh run view 53178318212 --log-failed --job 164676008328`.

## 4. Integration checks

- [x] 4.1 Run `pnpm test`, `pnpm test:toolchain`, and `pnpm test:maintenance` and verify they pass
- [x] 4.2 Run `pnpm exec openspec validate fix-ci-pipelines --strict` and verify it passes
- [x] 4.3 Verify `README.md`, `AGENTS.md`, and `PRODUCT.md` do not contradict the shipped bootstrap and live smoke behavior, and reconcile any that do

## Workflow follow-up

- Archive the change after a full green CI run on `main`.
