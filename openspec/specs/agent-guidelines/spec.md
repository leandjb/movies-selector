# agent-guidelines Specification

## Purpose

Defines the repository contract for automated contributors: a root agent guide that states the project's engineering rules, design-system sources of truth, and workflow, kept accurate by an automated check.

## Requirements

### Requirement: Repository provides a root agent guide
The repository MUST contain a file named `AGENTS.md` at its root, written in English, that serves as the single entry point for automated contributors.

#### Scenario: Guide exists at the root
- **WHEN** the automated test suite runs
- **THEN** it finds a non-empty `AGENTS.md` at the repository root

### Requirement: Guide declares the mandatory sections
`AGENTS.md` MUST contain a level-two heading for each of these sections: Project, Reference Files, Normative Language, Test-Driven Development, Design System, OpenSpec Workflow, Commands, and Security.

#### Scenario: Every mandatory section is present
- **WHEN** the automated test suite parses the level-two headings of `AGENTS.md`
- **THEN** every mandatory section heading is found

#### Scenario: Missing section fails the suite
- **WHEN** a mandatory section heading is removed from `AGENTS.md`
- **THEN** the automated test suite fails and names the missing section

### Requirement: Guide references only existing files
Every repository-relative path that `AGENTS.md` lists in its Reference Files section MUST resolve to a file or directory tracked in the repository. Paths to local-only tooling (ignored by git) MUST NOT appear in that section.

#### Scenario: Every referenced path exists
- **WHEN** the automated test suite resolves each path listed in the Reference Files section
- **THEN** each path exists in the repository

#### Scenario: Broken reference fails the suite
- **WHEN** the Reference Files section lists a path that does not exist
- **THEN** the automated test suite fails and names the broken path

### Requirement: Guide mandates RFC 2119 language
The Normative Language section MUST require that specifications, designs, and tasks use the RFC 2119 / RFC 8174 keywords (MUST, MUST NOT, SHALL, SHALL NOT, SHOULD, SHOULD NOT, MAY) in their normative sense, and that all project artifacts are written in English.

#### Scenario: Normative rules are stated
- **WHEN** the automated test suite reads the Normative Language section
- **THEN** it contains the identifiers `RFC 2119` and `RFC 8174` and the keywords `MUST`, `SHOULD`, and `MAY`

### Requirement: Guide mandates test-driven development without human verification
The Test-Driven Development section MUST require that every behavior change starts with a failing automated test, that tests follow the Arrange-Act-Assert structure, and that no task or acceptance criterion depends on a human verification step.

#### Scenario: TDD rules are stated
- **WHEN** the automated test suite reads the Test-Driven Development section
- **THEN** it contains the terms `Arrange`, `Act`, `Assert`, and a rule forbidding human or manual verification steps

### Requirement: Guide names the design-system sources of truth
The Design System section MUST identify `DESIGN.md`, `PRODUCT.md`, `.impeccable/design.json`, and `.impeccable/config.json` as the authoritative design sources, MUST forbid restyling without an explicit instruction, and MUST require the impeccable detector and an automated accessibility audit to pass before a UI change is complete.

#### Scenario: Design sources are named
- **WHEN** the automated test suite reads the Design System section
- **THEN** it mentions each of `DESIGN.md`, `PRODUCT.md`, `.impeccable/design.json`, and `.impeccable/config.json`

### Requirement: Guide forbids committed secrets
The Security section MUST forbid committing API keys, tokens, or `.env` files, and MUST require secrets to be supplied through environment variables or CI secrets.

#### Scenario: Secret rule is stated
- **WHEN** the automated test suite reads the Security section
- **THEN** it contains a rule forbidding committed secrets and naming environment variables as the supply mechanism
