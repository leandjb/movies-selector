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
The images and CI host jobs MUST use the exact Node.js 24 version declared in `.node-version`, the exact Corepack version declared in `scripts/toolchain.env`, and the pnpm version declared in `package.json` `packageManager`. The pnpm version MUST NOT be repeated in another file. Dependency installation MUST use the frozen lockfile and MUST fail when the lockfile is out of date.

#### Scenario: Pinned versions are reported
- **WHEN** the smoke suite queries `node --version`, `corepack --version`, and `pnpm --version` inside the test service
- **THEN** Node reports the version in `.node-version`, Corepack reports the pinned version, and pnpm reports the version declared in `package.json`

#### Scenario: Browser image reports the same package manager
- **WHEN** the smoke suite queries `corepack --version` and `pnpm --version` inside the browser-toolchain image
- **THEN** both report the same pinned versions as the test service

#### Scenario: No duplicate pnpm pin exists
- **WHEN** a repository guard scans `compose.yaml`, `Dockerfile`, and the CI workflows
- **THEN** no hard-coded pnpm version or `get.pnpm.io` installer is present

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
Continuous integration MUST run the Compose smoke suite and the toolchain smoke suite on every push and pull request on a Docker-capable runner, and MUST fail the build when either suite fails.

#### Scenario: Smoke suite gates the pipeline
- **WHEN** a push triggers the CI workflow
- **THEN** a job runs the Compose smoke suite and the workflow fails if that job fails

#### Scenario: Toolchain smoke gates the pipeline
- **WHEN** a push or pull request triggers the CI workflow
- **THEN** a job runs the toolchain smoke suite
- **AND** the build and deploy jobs need that job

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
Every Playwright-backed accessibility, smoke, geometry, end-to-end, and live smoke suite SHALL run in an image built `FROM mcr.microsoft.com/playwright:v1.66.0-noble`, including local Docker commands and CI. Chromium, Firefox, and WebKit SHALL come from that image. The browser-toolchain image SHALL add only the pinned Corepack and pnpm bootstrap. The Chromium 79 legacy engine SHALL run in a derived image built `FROM` that pinned image. The derived image adds only the same bootstrap and a Chromium 79 build pinned by revision and SHA-256 checksum.

#### Scenario: Docker browser suite uses the approved image
- **WHEN** a browser-test service is inspected or executed
- **THEN** its image is built from a Dockerfile stage that starts `FROM mcr.microsoft.com/playwright:v1.66.0-noble`

#### Scenario: CI uses the same browser image
- **WHEN** continuous integration resolves the browser-test job
- **THEN** the job uses the same Compose services as the local container command

#### Scenario: Legacy engine image derives from the pinned image
- **WHEN** the repository guard reads the Dockerfile stage used by the legacy end-to-end service
- **THEN** the stage starts `FROM mcr.microsoft.com/playwright:v1.66.0-noble`, pins the Chromium 79 revision, and verifies the archive with a SHA-256 checksum

#### Scenario: Cross-browser engines come from the image
- **WHEN** the end-to-end service starts Firefox or WebKit
- **THEN** the browser executable is the one shipped in the pinned Playwright image, and no `playwright install` step runs

### Requirement: Browser and end-to-end suites refuse host execution
The accessibility, end-to-end, live-smoke, and fixture-recording suites SHALL start only inside a container built from the project's Dockerfile. Outside such a container, each suite SHALL exit non-zero before launching a browser and SHALL print the Docker Compose command that runs it.

#### Scenario: End-to-end suite is started on the host
- **WHEN** `pnpm test:e2e` runs outside a project container
- **THEN** the command exits non-zero without launching a browser
- **AND** the output names `docker compose run --rm e2e`

#### Scenario: Accessibility suite is started on the host
- **WHEN** `pnpm test:a11y` runs outside a project container
- **THEN** the command exits non-zero and names `docker compose run --rm browser-test`

#### Scenario: Suite runs inside its Compose service
- **WHEN** the same suite runs through its documented Compose service
- **THEN** the container guard passes and the suite executes

### Requirement: Package manager bootstrap is single-sourced
Every environment SHALL obtain pnpm through one repository bootstrap script. The script SHALL install the pinned Corepack from its release archive only when Corepack is missing or reports another version, SHALL verify the archive's SHA-512 integrity before use, and SHALL activate the pnpm version from `package.json`. It SHALL NOT invoke `npm` or `npx`.

#### Scenario: Corepack is missing
- **WHEN** the bootstrap script runs in an image whose Node runtime has no Corepack
- **THEN** it installs the pinned Corepack, verifies its integrity, and activates the pinned pnpm

#### Scenario: Integrity does not match
- **WHEN** the downloaded Corepack archive does not match the pinned SHA-512 value
- **THEN** the script exits non-zero and does not activate any package manager

#### Scenario: Pinned Corepack is already present
- **WHEN** Corepack already reports the pinned version
- **THEN** the script downloads nothing and only activates the pinned pnpm

### Requirement: Toolchain smoke level is fast and isolated
A `toolchain` test level SHALL verify three things: AAA conformance of every test file, rejection of host execution by the Docker-only guards, and the pinned Corepack and pnpm versions in the host bootstrap, the test image, and the browser-toolchain image. It SHALL be excluded from `pnpm test` and SHALL run through `pnpm test:toolchain`.

#### Scenario: Toolchain smoke passes on a conforming tree
- **WHEN** `pnpm test:toolchain` runs on a Docker-capable host with a conforming tree
- **THEN** every toolchain check passes and the command exits zero

#### Scenario: A drifted pin fails the smoke
- **WHEN** an image reports a Corepack or pnpm version different from the pinned sources
- **THEN** the toolchain smoke fails and names the image and both versions

### Requirement: Host browser installation is not required
Dockerized browser commands SHALL provide Chromium, Firefox, WebKit, and Chromium 79 without `playwright install`, a browser download, or a browser executable on the host or WSL. Browser downloads SHALL happen only while a container image is built.

#### Scenario: Browser suite starts from a clean host
- **WHEN** the suite runs on a host with Docker but no host Playwright browser installation
- **THEN** the suite starts, executes, and exits with the test status

#### Scenario: Legacy engine needs no host browser
- **WHEN** `docker compose run --rm e2e-legacy` runs on a host with Docker and no browser installed
- **THEN** Chromium 79 starts inside the container and the suite exits with its test status

### Requirement: Playwright package and image versions agree
The JavaScript Playwright version declared by the project SHALL match the `1.66.0` browser image version.

#### Scenario: Versions are compared
- **WHEN** the repository guard reads `package.json` and the Docker or CI browser image
- **THEN** both resolve to Playwright `1.66.0`

### Requirement: Docker artifacts require active consumers
Every Compose service, Dockerfile stage, named image, named volume, network declaration, build argument, and Docker-specific helper SHALL have a current consumer in a documented command, workflow, test, or another retained build stage. A repository audit SHALL fail on an artifact that cannot prove an active consumer.

#### Scenario: Docker artifact has an active consumer
- **WHEN** the Docker inventory resolves a service, stage, image, volume, network, or helper
- **THEN** the report identifies at least one retained command, workflow, test, or dependency path that uses it

#### Scenario: Docker artifact is unused
- **WHEN** the inventory cannot find an active consumer for a Docker artifact
- **THEN** the artifact is recorded as removable and its references are removed only after the relevant Docker smoke command passes

### Requirement: Legacy Docker paths require active specifications
A legacy Docker service or image MAY remain only while an active specification, compatibility matrix, workflow, or published command requires that engine or runtime. Cleanup MUST NOT remove a still-required legacy path solely because it is older than the primary image.

#### Scenario: Legacy path remains required
- **WHEN** an active browser-compatibility or end-to-end requirement still names Chromium 79
- **THEN** the matching service and derived image remain available and pass their Docker smoke and end-to-end commands

#### Scenario: Legacy path is superseded
- **WHEN** an approved earlier change removes the final requirement and consumer for a legacy path
- **THEN** cleanup may remove its stage, service, image, command, and tests after the inventory names the superseding change

### Requirement: Docker cleanup is project-scoped
Repository cleanup commands SHALL target only this project's Compose project, labeled containers, named images, named volumes, and build cache created by the tested project. They SHALL NOT use global unscoped pruning or delete another project's containers, networks, volumes, or images.

#### Scenario: Project teardown is reproducible
- **WHEN** the cleanup smoke runs its teardown command
- **THEN** this project's stopped containers, declared volumes, orphan services, and removable local images are removed through Compose
- **AND** unrelated Docker resources are not requested or removed

#### Scenario: Global prune is rejected
- **WHEN** repository guards inspect Docker helper commands and CI workflows
- **THEN** no `docker system prune`, global `docker container prune`, global `docker volume prune`, global `docker image prune`, or global `docker network prune` command is present

### Requirement: Required Docker commands remain green after pruning
The Docker cleanup SHALL finish by rebuilding the retained services and rerunning each documented Compose command that consumes those services. A removed artifact SHALL NOT leave stale package scripts, documentation, workflow jobs, tests, or Compose references.

#### Scenario: Retained services rebuild after cleanup
- **WHEN** project-scoped teardown removes the obsolete artifacts
- **THEN** the retained development, test, accessibility, end-to-end, live-smoke, preview, and required legacy services rebuild or run according to their documented consumers

#### Scenario: Stale reference is detected
- **WHEN** documentation, CI, tests, or package scripts refer to a removed Docker artifact
- **THEN** a repository guard fails and identifies the stale reference
