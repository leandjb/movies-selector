# dev-environment Specification

## Purpose

Defines the reproducible containerized environment used to develop, test, and preview the site, so local runs and CI use the same toolchain and commands without host-installed dependencies beyond Docker.

## Requirements

### Requirement: Environment requires only Docker on the host
The environment MUST build and run every service using only Docker Engine with Compose v2 on the host. The services MUST NOT depend on host-installed Node.js, pnpm, or host `node_modules`.

#### Scenario: Build ignores host dependencies
- **WHEN** the stack is built on a machine whose working tree contains a `node_modules` directory
- **THEN** the build context excludes it and dependencies are installed inside the image from the frozen lockfile

### Requirement: Toolchain versions are pinned
The images MUST use Node.js major version 24 and the pnpm version declared in `package.json` `packageManager`. Dependency installation MUST use the frozen lockfile and MUST fail when the lockfile is out of date.

#### Scenario: Pinned versions are reported
- **WHEN** the smoke suite queries `node --version` and `pnpm --version` inside the test service
- **THEN** Node reports major version 24 and pnpm reports the version declared in `package.json`

### Requirement: Test service runs the automated suite
The `test` service MUST run the project's full default automated test suite and MUST exit with the suite's exit status. Its build context SHALL include archived completed OpenSpec changes used by repository guards. A failing service run SHALL preserve actionable output from the failed command so CI identifies the underlying guard failure.

#### Scenario: Passing suite exits zero
- **WHEN** `docker compose run --rm test` runs against a tree whose tests pass
- **THEN** the command exits with status 0

#### Scenario: Failing suite exits non-zero
- **WHEN** `docker compose run --rm test` runs and at least one test fails
- **THEN** the command exits with a non-zero status

#### Scenario: Archived change context is available
- **WHEN** the test image build context is prepared
- **THEN** archived completed OpenSpec changes remain available to repository guards
- **AND** host dependencies, secrets, coverage output, and distribution output remain excluded

#### Scenario: Missing archived context fails the guard
- **WHEN** the Docker test context omits completed archived changes required by a repository guard
- **THEN** the test-maintenance guard reports the missing context
- **AND** the Docker test service exits non-zero

#### Scenario: Test service failure preserves guard diagnostics
- **WHEN** the test service exits non-zero because the requirement-to-test inventory rejects repository state
- **THEN** the CI-visible output identifies the missing scenarios, invalid aliases, or missing archived context that caused the rejection
- **AND** the output does not report only an opaque non-zero status

### Requirement: Preview service serves a production-like site
The `preview` service MUST serve the site's production artifacts from an immutable image, without bind mounts, as a non-root process, on a host port that defaults to 8080 and is configurable through the `PREVIEW_PORT` environment variable.

#### Scenario: Preview serves the page
- **WHEN** the `preview` service is started and reports healthy
- **THEN** an HTTP GET of `/` on the configured port returns status 200 with the page markup

#### Scenario: Preview reports health
- **WHEN** the `preview` service is started
- **THEN** its container health check reaches the healthy state within 30 seconds

#### Scenario: Preview runs unprivileged
- **WHEN** the smoke suite inspects the running `preview` container
- **THEN** the serving process does not run as user root

### Requirement: Dev service reflects working-tree edits
The `dev` service MUST serve the working tree through bind mounts so that a saved source change is served on the next request without rebuilding the image. Its host port MUST default to 4321 and be configurable through the `DEV_PORT` environment variable.

#### Scenario: Edit is visible without rebuild
- **WHEN** a file in the served working tree changes while the `dev` service runs
- **THEN** the next HTTP GET for that file returns the changed content

### Requirement: Environment never bakes secrets into images
Images MUST NOT contain `.env` files, API keys, or tokens. Secrets MUST be supplied at run time through environment variables.

#### Scenario: Built image contains no env files
- **WHEN** the smoke suite lists the files of the built `preview` and `test` images
- **THEN** no `.env` file is present

### Requirement: CI verifies the environment
Continuous integration MUST run the Compose smoke suite on every push and pull request on a Docker-capable runner, and MUST fail the build when the smoke suite fails.

#### Scenario: Smoke suite gates the pipeline
- **WHEN** a push triggers the CI workflow
- **THEN** a job runs the Compose smoke suite and the workflow fails if that job fails

### Requirement: Dev service receives the TMDB key explicitly
The `dev` service SHALL pass `PUBLIC_TMDB_API_KEY` to the dev server from the untracked `.env` file or, when the file is absent, from the host shell environment. The `preview` and `test` services MUST NOT receive the variable, so their images and runs stay keyless.

#### Scenario: Dev reads the key from the environment
- **WHEN** the resolved Compose configuration of `dev` is inspected with the variable set in the host environment
- **THEN** the `dev` service lists `PUBLIC_TMDB_API_KEY` with that value

#### Scenario: Preview and test stay keyless
- **WHEN** the resolved Compose configuration is inspected with the variable set in the host environment
- **THEN** neither `preview` nor `test` lists `PUBLIC_TMDB_API_KEY`, and no build argument carries it

#### Scenario: Dev serves a TMDB-enabled build
- **WHEN** the `dev` service starts with a valid v3-shaped key in the environment
- **THEN** the page it serves is bundled with TMDB enabled

### Requirement: Browser suites use the pinned Playwright image
Every Playwright-backed accessibility, smoke, geometry, and end-to-end suite SHALL run in `mcr.microsoft.com/playwright:v1.66.0-noble`, including local Docker commands and CI.

#### Scenario: Docker browser suite uses the approved image
- **WHEN** a browser-test service is inspected or executed
- **THEN** its base image is `mcr.microsoft.com/playwright:v1.66.0-noble`

#### Scenario: CI uses the same browser image
- **WHEN** continuous integration resolves the browser-test job
- **THEN** the job uses the same `v1.66.0-noble` image as the local container command

### Requirement: Host browser installation is not required
Dockerized browser commands SHALL provide dependencies and Chromium without `playwright install`, browser downloads, or a browser executable on the host or WSL.

#### Scenario: Browser suite starts from a clean host
- **WHEN** the suite runs on a host with Docker but no host Playwright browser installation
- **THEN** the suite starts, executes, and exits with the test status

### Requirement: Playwright package and image versions agree
The JavaScript Playwright version declared by the project SHALL match the `1.66.0` browser image version.

#### Scenario: Versions are compared
- **WHEN** the repository guard reads `package.json` and the Docker or CI browser image
- **THEN** both resolve to Playwright `1.66.0`
