# Design

## Context

See `proposal.md`. The predecessor changes will add reference, navigation, Add-dialog, focus, and Details-panel proof. This final change SHALL remove only superseded branches and tests after the replacement requirements and locations are inventoried.

## Goals / Non-Goals

**Goals:**

- Build an evidence-backed requirement-to-test inventory.
- Remove duplicate or obsolete tests without lowering scenario coverage.
- Remove obsolete UI selectors or branches only when runtime output is unchanged.
- Record suite counts and durations before and after cleanup.

**Non-Goals:**

- This change SHALL NOT be applied before the four predecessor changes are complete.
- This change SHALL NOT silently fix runtime defects.
- This change SHALL NOT replace automated verification with human review.

## Decisions

### Inventory SHALL precede deletion

The cleanup SHALL map every active OpenSpec scenario to at least one retained test through exact title matching or a reviewed alias. A candidate SHALL be removable only when the inventory shows that its behavior is removed, superseded, or covered through the same externally observable boundary.

Inventory evidence is preferred over visual similarity of fixtures because shared setup does not prove duplicate assertions.

### Cleanup SHALL preserve test-level boundaries

Pure parsing and model behavior SHALL remain at unit or integration level. Browser-only rendering, focus geometry, contrast, and motion SHALL remain in the accessibility level. Consolidation SHALL NOT move unrelated slow scenarios into Chromium.

This is preferred because it preserves fast, failure-local proof while retaining browser-only evidence.

### UI deletion SHALL be behavior-neutral

Obsolete styles, selectors, and code branches MAY be removed only after the predecessor tests prove the replacement path. If cleanup exposes an unplanned defect, the defect SHALL be captured by a separate or earlier change and cleanup SHALL not make a silent production fix.

## Risks / Trade-offs

- An inventory alias MAY become stale -> mitigated by validating aliases against retained files and test titles.
- Cleanup MAY accidentally reduce browser coverage -> mitigated by before-and-after inventory comparison and full-suite proof.
- Runtime code deletion MAY alter hidden behavior -> mitigated by requiring unchanged normative output and full integration and accessibility runs.

## Migration Plan

1. Verify all predecessor tasks and strict OpenSpec validation are complete.
2. Capture baseline test counts and durations at unit, integration, and accessibility levels.
3. Run the inventory and list removal candidates with retained replacements.
4. Remove candidates, rerun the inventory and full proof, and compare coverage counts.

## Open Questions

- None.
