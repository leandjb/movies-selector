# Design

## Context

See `proposal.md`. The existing reference files already contain partial contracts, but they MUST be reconciled before dependent UI work. The current change SHALL update references and automated guards only.

## Goals / Non-Goals

**Goals:**

- Assign one responsibility to each reference source.
- Keep human-readable and machine-readable interface contracts synchronized.
- Make RFC 2119, TDD, Arrange-Act-Assert, and automated proof explicit.
- Define the five-change dependency order and browser-container requirement.

**Non-Goals:**

- This change SHALL NOT modify application runtime code.
- This change SHALL NOT add or modify spec-level user behavior.
- This change SHALL NOT remove obsolete tests.

## Decisions

### Each reference SHALL own one concern

`AGENTS.md` SHALL be the contributor entry point. `PRODUCT.md` SHALL own product and user behavior. `DESIGN.md` SHALL own readable visual and interaction rules. `.impeccable/design.json` SHALL own paired tokens and component recipes. `.impeccable/config.json` SHALL record only justified detector exceptions. `README.md` SHALL own commands and environment setup.

Keeping ownership explicit is preferred over a single duplicated document because it preserves the project's existing sources while making drift detectable.

### The paired design contracts SHALL be updated together

The human-readable focus, modal, board, and Details recipes SHALL have corresponding machine-readable Impeccable terms. Automated guards SHALL compare the required concepts without copying token values into prose that does not own them.

This is preferred over detector-only validation because a passing detector does not prove that contributor and product guidance agree.

### Reference changes SHALL use failing-first guards

Focused Vitest guards SHALL be added or updated before reference prose. A guard SHALL inspect the required reference files, exact sequence, RFC keywords, AAA markers, automated commands, and absence of application-authored emoji or human verification steps.

This is preferred over manual review because the repository requires automated completion proof.

## Risks / Trade-offs

- Broad reference edits MAY hide unrelated stale prose -> mitigated by limiting each file to the contract areas named in the proposal.
- A docs-only guard MAY pass on text without shipped synchronization -> mitigated by cross-file checks and the existing Impeccable detector.
- A future defect change MAY redefine the contract -> mitigated by the explicit dependency order and strict OpenSpec validation.

## Migration Plan

1. Write failing reference-guard tests with Arrange-Act-Assert.
2. Update the six reference surfaces and paired recipes.
3. Run focused reference tests, `pnpm test:unit`, and strict OpenSpec validation.
4. Mark this change complete before dependent UI plans are applied.

## Open Questions

- None.

