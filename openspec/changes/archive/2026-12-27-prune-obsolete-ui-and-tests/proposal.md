# Proposal

## Why

The three behavior-fix changes will add stronger automated proof, which may leave obsolete or redundant UI branches and tests. Cleanup MUST occur only after all predecessor contracts are complete and replacement coverage is proven.

## What Changes

- Build a requirement-to-test inventory for the current scenarios and retained test locations.
- Remove or consolidate only tests that are obsolete or duplicated by retained automated proof.
- Remove obsolete UI branches or selectors only when the inventory shows that the active behavior has moved or is covered elsewhere.
- Re-run the full unit, integration, accessibility, build, detector, and strict OpenSpec gates.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- None.

## Impact

- Obsolete UI and test files identified by the inventory
- Requirement-to-test maintenance metadata and reports
- No user-visible behavior SHALL change
- No cleanup SHALL reduce active automated scenario coverage
