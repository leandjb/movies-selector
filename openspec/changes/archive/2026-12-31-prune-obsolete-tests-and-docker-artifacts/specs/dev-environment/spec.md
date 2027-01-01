# Spec Delta

## ADDED Requirements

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
