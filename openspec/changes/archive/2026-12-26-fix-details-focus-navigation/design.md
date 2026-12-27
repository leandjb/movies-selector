# Design

## Context

See `proposal.md` and the delta specs. The panel currently focuses the active body for scrolling and intercepts Up/Down, but only tabs handle Left/Right. A document-level listener also closes Details on Back/Escape, so internal focus levels are not explicit.

## Goals / Non-Goals

**Goals:**

- Make tabs, body, and body controls distinct focus levels.
- Give every level an unambiguous D-pad exit.
- Use one Back/Escape owner to avoid panel closure races.
- Preserve focus and selected card after cancellation.
- Keep board scroll stationary while the body scrolls.

**Non-Goals:**

- Change Details data, tabs, or external links.
- Replace the country selector in this change.
- Add a new visual Back button.
- Trap focus inside the panel after the user chooses to leave it.

## Decisions

### Focus hierarchy

The controller SHALL model:

```text
TAB
  -> BODY
       -> CONTROL
```

Navigation upward is:

```text
CONTROL -> TAB
BODY    -> TAB
TAB     -> CLOSE PANEL -> SELECTED CARD
```

The country popover SHALL insert a higher-priority child state before `CONTROL -> TAB`.

### Direction semantics

- Tab + Left/Right SHALL switch tabs.
- Tab + Down SHALL focus the active body.
- Body + Left/Right SHALL focus the active tab.
- Body + Up at `scrollTop = 0` SHALL focus the active tab.
- Body + Up/Down away from a boundary SHALL scroll.
- Body controls + Up/Down SHALL follow rendered control order.

This keeps directional movement spatial and allows three exits without requiring a pointer: Up at top, Left/Right, and Back.

### Back and Escape ownership

The panel controller SHALL consume an internal Back/Escape transition and call `stopPropagation()`. The document-level close listener SHALL run only when the event is outside an already-handled panel state.

Priority:

```text
open country popover
    -> body/control
        -> tab
            -> close panel
```

Multiple competing close listeners were rejected because they can close the entire panel during a level transition.

### Focusable-content helpers

The controller SHALL derive focusable controls inside the active body and filter hidden/disabled elements. Movement among controls SHALL call `scrollIntoView({ block: "nearest" })`. About remains a static scroll region; Watch and Links use control navigation first.

Native tab order remains available, but D-pad navigation SHALL not depend on browser heuristics.

## Risks / Trade-offs

- **[Direction behavior may differ from standard tab widgets]** → Preserve standard Left/Right only at the tab level and document the body exit path.
- **[A Back event can still bubble globally]** → Stop propagation after every handled internal transition and prove it in browser tests.
- **[Controls are added asynchronously]** → Recompute the active-body control list at navigation time rather than caching stale nodes.
- **[Static About content and controls need different motion]** → Detect whether the active target is a body or descendant and apply scroll versus focus movement separately.
- **[Country selector has its own Escape ownership]** → Require popover cancellation to run before panel navigation.

## Migration Plan

1. Write failing unit, integration, and browser tests for body entry, boundary exit, Left/Right exit, control traversal, one-level Back, global event isolation, country cancellation, and focus return; observe red.
2. Add explicit focus-level state and event ownership to the Details controller.
3. Wire active-body control discovery and visibility scrolling.
4. Remove or narrow the conflicting document-level close path.
5. Refactor only after the focused suites prove all exit and close paths.
6. Run `pnpm test:integration`, `pnpm test:a11y`, `pnpm exec astro check`, `pnpm build`, and strict OpenSpec validation.

Rollback SHALL restore the previous body-scroll handler while retaining the panel's existing tab and close behavior.

## Open Questions

None.
