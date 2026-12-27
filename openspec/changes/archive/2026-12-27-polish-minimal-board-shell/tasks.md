# Tasks

## 1. Encode Failing Focus Behavior

- [x] 1.1 Add an AAA integration scenario for **First D-pad key moves from a populated board** and verify it fails before implementation with `pnpm test:integration -- spatial-navigation.test.ts`.
- [x] 1.2 Add an AAA integration scenario for **First D-pad key moves from an empty board** and verify it fails before implementation with `pnpm test:integration -- spatial-navigation.test.ts`.
- [x] 1.3 Add a Chromium geometry scenario for **Adjacent controls are focused** and **Edge-aligned control is focused**; run `docker compose run --rm browser-test` and observe the intended focus-clipping or overlap failure.

## 2. Establish Initial Spatial Focus

- [x] 2.1 Implement one initial-target selection after board boot, preserving any modal, Details, or legacy-link focus owner; verify the new integration scenarios pass with `pnpm test:integration -- spatial-navigation.test.ts`.
- [x] 2.2 Prevent late metadata and status updates from stealing the established target; verify the hydration and stale-focus integration tests pass.

## 3. Implement Complete Focus Geometry

- [x] 3.1 Replace the external offset focus recipe with the shared inset gold indicator and composed separator; verify focused unit style guards and `pnpm exec impeccable detect dist` pass after a build.
- [x] 3.2 Add the minimum focus gutter and scroll padding to carousel, modal, list, rail, and Details clipping ancestors; verify `docker compose run --rm browser-test` proves all four sides remain visible and non-overlapping.
- [x] 3.3 Refactor duplicated focus selectors into the shared recipe and verify `pnpm test:integration` and `pnpm test:unit` remain green.

## 4. Verify the Board Shell Change

- [x] 4.1 Run `pnpm exec astro check` and verify strict TypeScript and Astro checks pass.
- [x] 4.2 Run `pnpm build` and verify the static build succeeds.
- [x] 4.3 Run `pnpm test:unit`, `pnpm test:integration`, and `docker compose run --rm browser-test`; verify all levels pass.
- [x] 4.4 Run `pnpm exec openspec validate polish-minimal-board-shell --strict` and verify the change passes strict validation.

