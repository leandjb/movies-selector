# Spec Delta

## MODIFIED Requirements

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

### Requirement: CI verifies the environment
Continuous integration MUST run the Compose smoke suite and the toolchain smoke suite on every push and pull request on a Docker-capable runner, and MUST fail the build when either suite fails.

#### Scenario: Smoke suite gates the pipeline
- **WHEN** a push triggers the CI workflow
- **THEN** a job runs the Compose smoke suite and the workflow fails if that job fails

#### Scenario: Toolchain smoke gates the pipeline
- **WHEN** a push or pull request triggers the CI workflow
- **THEN** a job runs the toolchain smoke suite
- **AND** the build and deploy jobs need that job

### Requirement: Browser suites use the pinned Playwright image
Every Playwright-backed accessibility, smoke, geometry, end-to-end, and live smoke suite SHALL run in an image built `FROM mcr.microsoft.com/playwright:v1.66.0-noble`, including local Docker commands and CI. Chromium, Firefox, and WebKit SHALL come from that image. The browser-toolchain image SHALL add only the pinned Corepack and pnpm bootstrap. The Chromium 79 legacy engine SHALL run in a derived image built `FROM` that pinned image. The derived image adds only the same bootstrap and a Chromium 79 build pinned by revision and SHA-256 checksum.

#### Scenario: Docker browser suite uses the approved image
- **WHEN** a browser-test service is inspected or executed
- **THEN** its image is built from a Dockerfile stage that starts `FROM mcr.microsoft.com/playwright:v1.66.0-noble`

#### Scenario: CI uses the same browser image
- **WHEN** continuous integration resolves the browser-test and end-to-end jobs
- **THEN** the jobs run the same Compose services as the local container commands

#### Scenario: Legacy engine image derives from the pinned image
- **WHEN** the repository guard reads the Dockerfile stage used by the legacy end-to-end service
- **THEN** the stage starts `FROM mcr.microsoft.com/playwright:v1.66.0-noble`, pins the Chromium 79 revision, and verifies the archive with a SHA-256 checksum

#### Scenario: Cross-browser engines come from the image
- **WHEN** the end-to-end service starts Firefox or WebKit
- **THEN** the browser executable is the one shipped in the pinned Playwright image, and no `playwright install` step runs

## ADDED Requirements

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
