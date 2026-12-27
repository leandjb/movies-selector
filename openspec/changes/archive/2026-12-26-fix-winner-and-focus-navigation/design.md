# Design

## Context

See `proposal.md` for the motivation. The current navbar gives readiness state three DOM identities (`#readiness`, `#readiness-status`, and `#show-winner`), so status rendering and action rendering can drift. The board-level keyboard handler deliberately ignores dialogs, while `BoardDialogController` owns no arrow-key behavior for choice lists. `DetailsPanelController` handles tab, body, and control levels, but it has no declared route from the last body control or the bottom of static scrolling to the fixed source action.

The repository requires strict TypeScript controllers, injected DOM/window dependencies, one bounded focus contract, TDD with Arrange-Act-Assert comments, and Dockerized Playwright proof for every TV focus surface.

## Goals / Non-Goals

**Goals:**

- Give readiness and winner activation one stable native control identity.
- Let Add choice lists respond to Up and Down without pointer use.
- Let Details body navigation leave vertical boundaries deterministically.
- Preserve current form-arrow ownership, import behavior, vote focus, and fixed source semantics.
- Prove the three defects with focused unit, integration, and browser tests before implementation.

**Non-Goals:**

- Change vote tallying, readiness calculation, winner results, or persistence.
- Change accepted import routes, validation, request limits, or async cancellation.
- Change provider data, Details content, external source URLs, or the two-tab model.
- Introduce a new UI framework, dialog library, or global focus manager.

## Decisions

### One readiness control owns both states

The navbar SHALL render one native button with `id="show-winner"` and the readiness class. The button SHALL be disabled and display `X votes left` while activation is unavailable; at full allocation it SHALL be enabled and display `Show winner`. The live announcement SHALL remain a separate non-interactive status node.

The renderer SHALL update that one button's text, disabled state, label, data state, and spatial-zone participation. The button SHALL be absent from the spatial zone while disabled because the controller filters disabled controls. The implementation SHALL not move focus automatically when the vote control changes readiness.

This is preferred to retaining a wrapper with a hidden child because one element cannot drift in visibility, identity, or focus availability. A custom role on a `div` was rejected because a native disabled button supplies correct semantics and keyboard exclusion without emulating them.

### Dialog arrows navigate the active choice group only

`BoardDialogController` SHALL own Up and Down navigation only for declared choice groups in the active screen. Add SHALL identify the main and Advanced choice groups; the controller SHALL collect their visible enabled controls, locate the active target, clamp at boundaries, and move focus without activating. Enter SHALL continue through the existing activation path.

Navigation SHALL return without consuming the event when focus is inside an input, text area, select, content-editable element, result row, Gist row, or route-specific form. This preserves title-search editing, Search result boundaries, Gist picklist behavior, Tab trapping, Escape, and Back.

A dialog-local listener is preferred to changing the board spatial graph because the board graph intentionally excludes dialogs. A global generic arrow handler was rejected because it would conflict with text entry and result-list behavior.

### Details vertical boundaries lead to the source action

`DetailsPanelController` SHALL retain its tab, body, and control levels. Down navigation SHALL move through visible body controls. When the last control is reached, Down SHALL focus the visible fixed source action. For a scrollable body with no later control, Down SHALL continue scrolling until the lower boundary and then focus the source action. If the source action is unavailable, focus SHALL return to the active tab rather than remain trapped.

Up from the source action SHALL return to the last visible body control, or to the body focus level when no control exists. Left, Right, Escape, or Back SHALL continue to ascend to the active tab and consume the event. From the tab, Back or Escape SHALL retain the existing panel-close behavior.

This is preferred to closing the panel on a body boundary because it preserves the selected tab and avoids accidental closure. Sending Down directly back to the tab at the last control was rejected because it would skip the reachable source action and make the source path inconsistent.

### Verification strategy

The first tests SHALL fail on the current regressions:

- a DOM contract proving exactly one `#show-winner` node in incomplete and complete states;
- a controller test for Add main and Advanced Up/Down clamping;
- a Details controller test covering last-control to source, lower-scroll to source, and source Up return;
- integration tests that enter the Add dialog and Details with Enter before navigating by arrows;
- Dockerized Playwright scenarios that prove Enter, arrows, Escape/Back, visible focus, and focus return for both surfaces.

Existing input/result-specific tests SHALL remain as regression proof rather than being replaced by the new choice-group tests.

## Risks / Trade-offs

- **[A disabled readiness button can be mistaken for an actionable button]** -> Use the native disabled state, passive label, separate live status, and existing contrast treatment; do not include it in the spatial focus zone while disabled.
- **[Dialog-wide arrows can steal form editing]** -> Limit navigation to the active declared choice group and ignore text or route-specific controls.
- **[Details body geometry varies with provider loading]** -> Recompute visible controls at key time and use existing scroll-into-view behavior after state changes.
- **[The fixed source is hidden]** -> Fall back to the active tab at the lower boundary rather than focusing a hidden anchor.
- **[Programmatic activation targets a disabled winner control]** -> Keep the existing tally guard and native disabled behavior, with tests for the incomplete path.

## Migration Plan

1. Add failing Arrange-Act-Assert unit and integration tests for the one-control readiness contract and both missing arrow paths.
2. Add failing Dockerized Playwright focus scenarios for Add and Details.
3. Replace the readiness wrapper and split status/button rendering with one disabled/enabled button while keeping the live region.
4. Add active-screen choice navigation to the dialog controller and declare the two Add choice groups.
5. Add Details lower and upper boundary exits around the fixed source action.
6. Update selectors and geometry references, then run strict OpenSpec validation, focused suites, type-check, Impeccable detection, full unit/integration suites, and the Dockerized browser suite.
7. Roll back by restoring the previous markup and focus handlers as one group if the browser proof reveals a focus-order regression; do not restore partial mixed behavior.

## Open Questions

None.
