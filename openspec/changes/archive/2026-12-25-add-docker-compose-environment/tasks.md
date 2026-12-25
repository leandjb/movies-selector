# Tasks

## 1. Smoke harness (red)

- [x] 1.1 Add `testPathIgnorePatterns: ["/node_modules/", "/tests/compose/"]` to the Jest config and a `test:compose` script that runs only `tests/compose` (design D3); verify `pnpm test` still passes and `pnpm test:compose` reports no tests found
- [x] 1.2 Create `tests/compose/compose.smoke.test.js` with a docker helper (`execFileSync`, captured exit status) and an `afterAll` that runs `docker compose down -v --remove-orphans`; write the toolchain-version test (Arrange-Act-Assert comments) and verify `pnpm test:compose` fails because `compose.yaml` does not exist
- [x] 1.3 Add the test-service exit-status tests (passing suite exits 0; `__no_such_test__` pattern exits non-zero) and verify they fail
- [x] 1.4 Add the preview tests (healthy within 30s via `up -d --wait`, GET `/` returns 200 containing `id="movie-grid"`, `id -u` is non-zero, `PREVIEW_PORT` override is honored) and verify they fail
- [x] 1.5 Add the dev live-edit test (temporary file written, fetched, rewritten, refetched, removed) honoring `DEV_PORT`, and verify it fails
- [x] 1.6 Add the isolation tests (no `.env*` file in the `test` and `preview` images; a temporary `node_modules/__marker__` is absent in the `test` image) and verify they fail

## 2. Images and services (green)

- [x] 2.1 Create `.dockerignore` per design D5 and verify the build-context marker test from 1.6 passes once the `test` image builds
- [x] 2.2 Create the multi-stage `Dockerfile` (toolchain, deps, test, site, runtime per design D1, with `ca-certificates` installed before `corepack prepare`); verify `docker build --target test .` and `docker build --target runtime .` both exit 0
- [x] 2.3 Create `compose.yaml` with the `dev`, `test`, and `preview` services per design D2 (ports, health check, read-only dev mount, no mounts on `test` or `preview`); verify `docker compose config --quiet` exits 0
- [x] 2.4 Run `pnpm test:compose` and verify every smoke test from group 1 passes

## 3. CI and documentation

- [x] 3.1 Add the `compose` job to `.github/workflows/tests.yml` per design D4 and verify `docker run --rm -v "$PWD:/repo" -w /repo rhysd/actionlint:latest` reports no errors
- [x] 3.2 Add a "Docker Compose" section to `README.md` documenting `docker compose up dev`, `docker compose run --rm test`, `docker compose up -d --wait preview`, the `DEV_PORT`/`PREVIEW_PORT` variables, and `pnpm test:compose`; verify each documented `docker compose` command is exercised by the smoke suite
- [x] 3.3 Add the Compose commands to the `Commands` section of `AGENTS.md`, stating that Compose is a development, test, and preview environment and GitHub Pages remains the host; verify `pnpm test tests/unit/agents-guide.test.js` passes

## 4. Integration

- [x] 4.1 Run `pnpm test` and `pnpm test:compose` and verify both exit 0, then run `pnpm exec openspec validate add-docker-compose-environment --strict` and verify the change is valid
