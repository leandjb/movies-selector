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

### Requirement: Guide mandates strict TypeScript UI-controller architecture
The root guide SHALL require interactive UI state to use strict TypeScript and object-oriented classes for cohesive controllers or Astro web-component behavior, while pure deterministic domain logic MAY remain functional.

#### Scenario: Architecture rule is present
- **WHEN** the automated repository guard reads `AGENTS.md`
- **THEN** it finds a rule requiring strict TypeScript and stateful object-oriented controllers without requiring framework runtime dependencies

#### Scenario: Pure domain logic remains allowed
- **WHEN** a pure validation or domain module is implemented with functions
- **THEN** the guide permits that structure when the module has no persistent UI lifecycle or DOM state

### Requirement: Guide mandates centralized bounded-data policy
The root guide SHALL require external inputs, remote responses, restored storage, rendered lists, and asynchronous queues to use shared validated limits before parsing or DOM creation.

#### Scenario: Bounded-data rule is present
- **WHEN** the automated repository guard reads `AGENTS.md`
- **THEN** it finds rules covering input length, response size, restored collection size, concurrency, retry, timeout, and cancellation

#### Scenario: Bounded-data behavior is tested
- **WHEN** a change introduces or modifies a bounded input or remote response path
- **THEN** its tasks include failing automated tests for the accepted boundary and oversized cases

### Requirement: Guide keeps automated D-pad verification mandatory
The root guide SHALL require every new TV focus surface, dialog, panel, carousel, list, and destructive action to prove keyboard and D-pad-equivalent navigation through automated tests.

#### Scenario: D-pad rules are stated
- **WHEN** the automated repository guard reads `AGENTS.md`
- **THEN** it finds the terms `D-pad`, `Enter`, `Escape`, focus return, and visible focus

#### Scenario: Manual navigation is not an acceptance step
- **WHEN** a change adds spatial navigation
- **THEN** the guide and tasks require browser or jsdom automation rather than a human verification step

### Requirement: Guide mandates final obsolete-test cleanup
The root guide SHALL require a final cleanup pass after coordinated behavior changes to remove tests that are duplicated or obsolete only when the normative requirement that they prove has moved or been removed.

#### Scenario: Cleanup rule is stated
- **WHEN** the automated repository guard reads the Test-Driven Development section
- **THEN** it finds a rule requiring evidence-based removal of obsolete tests after predecessor changes

#### Scenario: Cleanup cannot remove the only proof
- **WHEN** no retained automated test proves a still-active requirement
- **THEN** the cleanup fails and a replacement test MUST be retained or added

### Requirement: Guide mandates AAA phase preservation during cleanup
The root guide SHALL require every retained, consolidated, or rewritten Vitest test to keep explicit Arrange, Act, Assert comments and automated verification of that structure.

#### Scenario: Cleanup guard is stated
- **WHEN** the Test-Driven Development rules are checked
- **THEN** they mention Arrange, Act, Assert and prohibit test cleanup without automated full-suite proof

### Requirement: Reference contracts lead dependent changes
`AGENTS.md` SHALL be updated to the approved contributor workflow before dependent implementation changes are applied. Every later change SHALL reconcile the `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, and `README.md` statements that its own scope makes stale, in the same change as the code and tests that satisfy them. A change MUST NOT be archived while a reference source still contradicts the behavior it ships.

#### Scenario: Reference change is the first implementation prerequisite
- **WHEN** the planned UI and behavior work is split into multiple dependent changes
- **THEN** the contributor-guide change is complete before any dependent implementation change starts

#### Scenario: A conflict is detected
- **WHEN** a proposed implementation contract disagrees with a reference source
- **THEN** the implementation is blocked until the proposal or reference source is reconciled through OpenSpec

#### Scenario: A dependent change ships a new contract
- **WHEN** a dependent change alters a product, visual, or interaction rule described in a reference source
- **THEN** the same change updates that reference source before it is archived
- **AND** paired readable and machine-readable design statements change together

### Requirement: Reference sources stay synchronized
The referenced product, design, detector, and contributor documents SHALL describe the same active route model, interaction hierarchy, test policy, language policy, and cleanup order. Automated guards SHALL detect missing source coverage and invalid reference paths.

#### Scenario: Product and design sources agree
- **WHEN** repository guards inspect the approved references
- **THEN** every planned route, panel, country, first-visit, typography, and cleanup rule has a consistent representation in the applicable sources

#### Scenario: A required reference is missing
- **WHEN** a reference file or tracked reference path is absent
- **THEN** the automated repository guard fails and names the missing path

### Requirement: Guide requires Arrange-Act-Assert at every test level
`AGENTS.md` SHALL require every test body at every level to mark its Arrange, Act, and Assert phases with ordered comments. The levels are unit, integration, accessibility, end-to-end, live smoke, Compose smoke, and toolchain smoke. The repository guard SHALL check every `*.test.ts` file under `tests/`.

#### Scenario: Every level is named
- **WHEN** the automated guard reads the Test-Driven Development section
- **THEN** it finds each test level name together with `Arrange`, `Act`, and `Assert`

#### Scenario: A test at any level omits a phase
- **WHEN** a test body under any `tests/` level lacks an ordered `// Act` or `// Assert` comment
- **THEN** the AAA guard fails and names the file, line, and test title

### Requirement: Guide mandates Docker-only browser and end-to-end execution
`AGENTS.md` and `README.md` SHALL state that accessibility, end-to-end, live-smoke, and fixture-recording suites MUST run only through the documented Docker Compose services. They SHALL NOT document a host `pnpm` command as a supported way to run those suites.

#### Scenario: Docker commands are documented
- **WHEN** the guide and README are checked for browser and end-to-end instructions
- **THEN** each suite names its `docker compose run --rm <service>` command
- **AND** no host invocation is presented as supported

### Requirement: Guide pins the package-manager bootstrap
`AGENTS.md` SHALL state that the exact Node version, the exact Corepack version, and the pnpm version are pinned in committed sources. It SHALL state that every environment bootstraps pnpm through the single repository bootstrap script and that `npm` and `npx` MUST NOT be used, including for installing Corepack.

#### Scenario: Toolchain rule is documented
- **WHEN** the automated guard reads the guide
- **THEN** it finds the pinned Node and Corepack sources, the bootstrap script path, and the rule forbidding `npm` and `npx`

### Requirement: Change artifacts use English RFC 2119 language
OpenSpec proposals, specs, designs, tasks, and implementation-facing documentation SHALL be written in English. Normative behavior SHALL use RFC 2119 and RFC 8174 keywords in uppercase when the meaning is intended to be normative.

#### Scenario: Artifacts use normative English
- **WHEN** automated repository guards inspect planning artifacts
- **THEN** the artifacts are English and normative requirements use uppercase RFC 2119 keywords consistently

#### Scenario: A non-normative suggestion is documented
- **WHEN** a choice is optional rather than required
- **THEN** the artifact uses `MAY` or unambiguously marks the choice as optional instead of implying a requirement

### Requirement: Obsolete tests are cleaned only after replacement evidence
Obsolete or redundant tests SHALL be removed only in the final cleanup change, after replacement behavior has automated coverage and the full unit, integration, and accessibility suites pass. Removal MUST be justified by a requirement-to-test inventory and MUST NOT increase per-level duplication.

#### Scenario: Final cleanup is ready
- **WHEN** all preceding behavior changes have automated replacement coverage
- **THEN** the cleanup change MAY remove only superseded tests identified by the inventory

#### Scenario: Cleanup would reduce active coverage
- **WHEN** an obsolete-test candidate has no replacement for an active scenario
- **THEN** the candidate MUST remain and the cleanup task fails

### Requirement: Test cleanup uses a requirement-to-test inventory
Before any test removal, automation SHALL map active OpenSpec requirements and scenarios to unit, integration, and accessibility test locations. A candidate SHALL be removable only when its active scenario is absent, superseded, or covered by an explicit replacement.

#### Scenario: Inventory is complete
- **WHEN** the cleanup inventory runs after all behavior changes
- **THEN** every active scenario has at least one automated test location or the inventory fails

#### Scenario: A candidate lacks replacement coverage
- **WHEN** an obsolete-test candidate has no active replacement
- **THEN** the candidate remains and the cleanup task fails

### Requirement: Cleanup preserves coverage while reducing duplication
The final cleanup SHALL remove or merge redundant coverage without removing active scenarios. Pure logic and parser behavior SHALL remain at the lowest sufficient test level, while browser-only rendering, focus, contrast, and motion SHALL remain in the accessibility level.

#### Scenario: Coverage is superseded
- **WHEN** an old route or shell assertion duplicates a new panel or shell scenario
- **THEN** the old assertion MAY be removed after the inventory names its replacement

#### Scenario: A test belongs at a lower level
- **WHEN** a browser test duplicates deterministic module behavior already covered at unit or integration level
- **THEN** the browser case is consolidated or removed without dropping the browser-specific assertion

### Requirement: Per-level suite stays bounded
The cleanup SHALL record test counts and command duration for unit, integration, and accessibility before and after removal. It MUST NOT move unrelated slow scenarios into the browser level or leave duplicate fixtures that increase repeated setup work.

#### Scenario: Cleanup is measured
- **WHEN** the cleanup report compares before and after suite runs
- **THEN** active scenario coverage is unchanged or increased and per-level count/duration evidence is emitted

#### Scenario: A suite grows without new behavior
- **WHEN** a cleanup edit increases a test level's count or repeated fixture setup without new active scenarios
- **THEN** the cleanup gate fails until the work is deduplicated

### Requirement: Cleanup is the final verified change
Obsolete-test removal SHALL occur only after all preceding behavior changes pass their unit, integration, accessibility, build, detector, and strict OpenSpec checks. Cleanup completion MUST be proven again by the full suites after removal.

#### Scenario: Cleanup starts too early
- **WHEN** a predecessor behavior change is incomplete or failing
- **THEN** cleanup SHALL NOT remove tests

#### Scenario: Cleanup finishes
- **WHEN** final inventory and post-removal full-suite commands pass
- **THEN** obsolete tests are removed without manual verification or active-scenario loss

### Requirement: Guide enforces the reference-first interface sequence
`AGENTS.md` SHALL define `update-agent-guide-and-toolchain` as the first implementation prerequisite and SHALL list `polish-board-controls`, `stabilize-board-geometry`, `redesign-movie-card`, `refine-details-panel`, `harden-dpad-focus`, `fix-country-selector-full-list`, `add-portrait-mobile-feed`, `redesign-winner-reveal`, and `prune-obsolete-tests-and-docker-artifacts` in that dependency order.

#### Scenario: The change order is documented
- **WHEN** an automated repository guard reads the reference sequence
- **THEN** it finds all ten change names in the declared order

#### Scenario: The final change is the cleanup change
- **WHEN** an automated repository guard reads the reference sequence
- **THEN** `prune-obsolete-tests-and-docker-artifacts` is the last listed change

### Requirement: Guide requires Impeccable-first UI work
`AGENTS.md` SHALL require the reference contracts and Impeccable component recipes to be updated before UI implementation, and SHALL require the impeccable detector to pass before a UI task is complete.

#### Scenario: A UI task lacks reference reconciliation
- **WHEN** a planned UI task changes a component recipe without updating the paired design references
- **THEN** the repository guard fails with the missing reference file

### Requirement: Guide isolates browser verification in the Playwright container
`AGENTS.md` SHALL require Playwright browser suites and end-to-end tests to run in `mcr.microsoft.com/playwright:v1.66.0-noble`, and SHALL NOT require host or WSL browser installation.

#### Scenario: Browser command is documented
- **WHEN** the guide is checked for browser-test instructions
- **THEN** it points to the pinned Docker or Compose browser service and omits `playwright install` on the host

### Requirement: Guide preserves final cleanup coverage
The final cleanup change SHALL remove obsolete components and tests only after a requirement-to-test inventory proves replacement coverage, and SHALL NOT reduce active behavior coverage.

#### Scenario: Obsolete tests are inventoried
- **WHEN** the cleanup planning task identifies a test for removal
- **THEN** the task records the replacement scenario and proves the full suite remains green before removal

### Requirement: Cleanup is the tenth and final dependency
`prune-obsolete-tests-and-docker-artifacts` SHALL be the last listed implementation change and SHALL start only after the preceding nine changes are archived or otherwise proven complete with their required automated commands. The cleanup change MUST own obsolete component, test, and Docker-artifact removal exclusively.

#### Scenario: Cleanup starts in order
- **WHEN** a contributor starts the final cleanup
- **THEN** every predecessor change in the approved sequence is complete and its focused suites are green

#### Scenario: Cleanup starts before its predecessor
- **WHEN** a predecessor change remains incomplete or failing
- **THEN** cleanup SHALL stop before removing files or Docker configuration

### Requirement: Cleanup decisions are automated and recorded
The guide SHALL require a before inventory, per-candidate superseding requirement, retained replacement proof, after inventory, and full post-removal command evidence for every removed test or Docker artifact. Human inspection SHALL NOT replace those automated gates.

#### Scenario: Removal decision is complete
- **WHEN** a candidate is removed
- **THEN** the maintenance record identifies its category, superseding requirement, replacement, focused command, and post-cleanup result

#### Scenario: Manual inspection is proposed alone
- **WHEN** a cleanup task depends only on reading files or manually opening a browser
- **THEN** the task is incomplete and SHALL add an automated inventory or verification command

### Requirement: Cleanup preserves English and AAA policy
All cleanup-authored documentation, configuration, scripts, and test bodies SHALL be English. Every retained, moved, or rewritten test SHALL use explicit Arrange, Act, and Assert phase comments, and every normative cleanup rule SHALL use RFC 2119 keywords consistently in uppercase.

#### Scenario: Cleanup adds a test
- **WHEN** cleanup adds or rewrites an automated test
- **THEN** its comments identify Arrange, Act, and Assert in order and its contract wording is English

#### Scenario: Cleanup documentation is checked
- **WHEN** repository guards inspect changed planning and contributor documentation
- **THEN** normative requirements use uppercase RFC 2119 keywords and no cleanup-specific non-English prose is introduced
