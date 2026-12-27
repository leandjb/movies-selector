# Spec Delta

## ADDED Requirements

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
