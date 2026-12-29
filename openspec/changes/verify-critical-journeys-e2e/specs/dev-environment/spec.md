# Spec Delta

## MODIFIED Requirements

### Requirement: Browser suites use the pinned Playwright image
Every Playwright-backed accessibility, smoke, geometry, end-to-end, and live smoke suite SHALL run in `mcr.microsoft.com/playwright:v1.66.0-noble`, including local Docker commands and CI. Chromium, Firefox, and WebKit SHALL come from that image. The Chromium 79 legacy engine SHALL run in a derived image built `FROM` that pinned image. The derived image adds only a Chromium 79 build pinned by revision and SHA-256 checksum.

#### Scenario: Docker browser suite uses the approved image
- **WHEN** a browser-test service is inspected or executed
- **THEN** its base image is `mcr.microsoft.com/playwright:v1.66.0-noble`

#### Scenario: CI uses the same browser image
- **WHEN** continuous integration resolves the browser-test job
- **THEN** the job uses the same `v1.66.0-noble` image as the local container command

#### Scenario: Legacy engine image derives from the pinned image
- **WHEN** the repository guard reads the Dockerfile stage used by the legacy end-to-end service
- **THEN** the stage starts `FROM mcr.microsoft.com/playwright:v1.66.0-noble`, pins the Chromium 79 revision, and verifies the archive with a SHA-256 checksum

#### Scenario: Cross-browser engines come from the image
- **WHEN** the end-to-end service starts Firefox or WebKit
- **THEN** the browser executable is the one shipped in the pinned Playwright image, and no `playwright install` step runs

### Requirement: Host browser installation is not required
Dockerized browser commands SHALL provide Chromium, Firefox, WebKit, and Chromium 79 without `playwright install`, a browser download, or a browser executable on the host or WSL. Browser downloads SHALL happen only while a container image is built.

#### Scenario: Browser suite starts from a clean host
- **WHEN** the suite runs on a host with Docker but no host Playwright browser installation
- **THEN** the suite starts, executes, and exits with the test status

#### Scenario: Legacy engine needs no host browser
- **WHEN** `docker compose run --rm e2e-legacy` runs on a host with Docker and no browser installed
- **THEN** Chromium 79 starts inside the container and the suite exits with its test status
