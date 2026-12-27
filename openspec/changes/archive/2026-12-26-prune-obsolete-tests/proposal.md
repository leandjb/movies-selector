# Proposal

## Why

The new shell, side panel, redirect, search navigation, country policy, and first-visit seed supersede several old route and state assertions. Removing those tests without evidence could reduce scenario coverage or create an overloaded suite, so cleanup MUST be a final, audited change.

## What Changes

- Generate an automated requirement-to-test inventory across OpenSpec scenarios and the unit, integration, and accessibility levels.
- Classify tests as active, redundant, or obsolete only from that inventory.
- Remove obsolete independent `/movie/` UI tests, old two-bar shell assertions, old empty-first-visit assertions, row-only search navigation assertions, and emoji or old-close geometry assertions after replacement coverage exists.
- Merge redundant fixtures and parameterize equivalent cases without reducing the number of active scenarios.
- Prevent one level from accumulating tests that belong to a lower, faster level.
- Preserve automated scenario-name, Arrange-Act-Assert, no-secrets, detector, contrast, and keyboard guards.
- Require a full green unit, integration, and a11y run before and after removal.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `agent-guidelines`: Obsolete-test cleanup SHALL use a requirement-to-test inventory, preserve active scenario coverage, avoid per-level duplication, and finish with full-suite automated evidence.

## Impact

- Unit, integration, and accessibility test files, fixtures, helpers, and test-maintenance utilities.
- No product behavior or runtime source SHALL be changed by this cleanup.
- The change SHALL run last, after `seed-prequel-trilogy`, and SHALL be the gate for archiving the behavior changes.
