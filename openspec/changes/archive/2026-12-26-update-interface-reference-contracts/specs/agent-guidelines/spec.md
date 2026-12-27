# Spec Delta

## ADDED Requirements

### Requirement: Guide enforces the reference-first interface sequence
`AGENTS.md` SHALL define `update-interface-reference-contracts` as the first implementation prerequisite and SHALL list `polish-minimal-board-shell`, `simplify-add-dialog-controls`, `refine-details-panel-surface`, and `prune-obsolete-ui-and-tests` in that dependency order.

#### Scenario: The change order is documented
- **WHEN** an automated repository guard reads the reference sequence
- **THEN** it finds all five change names in the declared order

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
