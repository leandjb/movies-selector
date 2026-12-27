# Proposal

## Why

The current reference contracts describe a text-first Close action, a compact footer, three Details tabs, six-pixel controls, and host-assisted browser testing. The approved direction now requires an entirely footerless board, squircle-inspired glass controls, consistent `x` Close actions, two Details tabs, Docker-only Playwright execution, and a stricter shared focus-ring contract. These reference changes must be explicit before dependent implementation changes begin.

## What Changes

- Update `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, and `README.md` as the first implementation prerequisite.
- Replace the previous approved sequence with this dependency order:
  1. `update-interface-reference-contracts`
  2. `polish-minimal-board-shell`
  3. `simplify-add-dialog-controls`
  4. `refine-details-panel-surface`
  5. `prune-obsolete-ui-and-tests`
- Define one squircle-inspired, progressively enhanced shape recipe for buttons, inputs, modals, dialogs, the vote budget, readiness, Close controls, provider chips, and Details surfaces.
- Define one focus recipe that keeps all four sides of the indicator visible with a contrast separator, focus gutter, and clipped-container rules.
- Define the footerless product shell and move source, author, and copyright information to `<head>` metadata or structured data.
- Require every Playwright browser suite, smoke check, and end-to-end scenario to run in `mcr.microsoft.com/playwright:v1.66.0-noble`; host or WSL Playwright browser installation MUST NOT be required.
- Require OpenSpec, design, task, and project reference text to use RFC 2119 / RFC 8174 normative language and TDD acceptance evidence.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `agent-guidelines`: define the new five-change dependency order, Docker-only browser test policy, Impeccable-first UI contract, and final cleanup safeguards.
- `visual-theme`: define squircle-inspired controls, the shared focus geometry, footerless shell metadata, and the revised component recipes.
- `accessibility`: require complete unclipped focus indicators and browser or E2E proof for every TV focus surface.
- `dev-environment`: require the browser test service to use the pinned `mcr.microsoft.com/playwright:v1.66.0-noble` image and prohibit host-installed browsers as an acceptance prerequisite.

## Impact

This change affects repository governance and reference artifacts only. It updates design and agent documentation, Impeccable source-of-truth JSON, OpenSpec requirements, Docker and CI contracts, package versions, README commands, and repository guard tests. No product behavior is implemented by this change.
