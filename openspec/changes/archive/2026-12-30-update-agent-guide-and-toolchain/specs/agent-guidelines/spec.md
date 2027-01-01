# Spec Delta

## MODIFIED Requirements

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

### Requirement: Guide enforces the reference-first interface sequence
`AGENTS.md` SHALL define `update-agent-guide-and-toolchain` as the first implementation prerequisite and SHALL list `polish-board-controls`, `stabilize-board-geometry`, `redesign-movie-card`, `refine-details-panel`, `harden-dpad-focus`, `fix-country-selector-full-list`, `add-portrait-mobile-feed`, `redesign-winner-reveal`, and `prune-obsolete-tests-and-docker-artifacts` in that dependency order.

#### Scenario: The change order is documented
- **WHEN** an automated repository guard reads the reference sequence
- **THEN** it finds all ten change names in the declared order

#### Scenario: The final change is the cleanup change
- **WHEN** an automated repository guard reads the reference sequence
- **THEN** `prune-obsolete-tests-and-docker-artifacts` is the last listed change

## ADDED Requirements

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
