# Spec Delta

## ADDED Requirements

### Requirement: Reference contracts lead dependent changes
`AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, and `README.md` SHALL be updated to the approved behavior before dependent implementation changes are applied. A later change MUST NOT silently define a product or visual contract that conflicts with these sources.

#### Scenario: Reference change is the first implementation prerequisite
- **WHEN** the planned UI and behavior work is split into multiple dependent changes
- **THEN** the reference-contract change is complete before any dependent implementation change starts

#### Scenario: A conflict is detected
- **WHEN** a proposed implementation contract disagrees with a reference source
- **THEN** the implementation is blocked until the proposal or reference source is reconciled through OpenSpec

### Requirement: Reference sources stay synchronized
The referenced product, design, detector, and contributor documents SHALL describe the same active route model, interaction hierarchy, test policy, language policy, and cleanup order. Automated guards SHALL detect missing source coverage and invalid reference paths.

#### Scenario: Product and design sources agree
- **WHEN** repository guards inspect the approved references
- **THEN** every planned route, panel, country, first-visit, typography, and cleanup rule has a consistent representation in the applicable sources

#### Scenario: A required reference is missing
- **WHEN** a reference file or tracked reference path is absent
- **THEN** the automated repository guard fails and names the missing path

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
