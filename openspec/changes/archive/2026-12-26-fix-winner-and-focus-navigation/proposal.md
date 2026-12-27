# Proposal

## Why

The readiness region currently renders a wrapper and a nested winner button, while Add and Details expose focus paths that strand keyboard and TV D-pad users. These regressions bypass existing interaction contracts even though the surrounding click and pointer flows work.

## What Changes

- Replace the readiness wrapper, status node, and nested winner button with one `#show-winner` control whose label and enabled state represent both `X votes left` and `Show winner`.
- Add deterministic Up and Down navigation among the Add dialog's visible main choices and Advanced import routes without changing input-owned arrow behavior.
- Make the Details panel's scrollable body escapable by D-pad: body and control boundaries SHALL provide a deterministic route to the fixed source action or active tab without closing the panel accidentally.
- Add focused unit, integration, and Dockerized Playwright proof for the single winner control and both focus regressions.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `voting`: the readiness and winner states SHALL be represented by one stable control and SHALL preserve the existing focus behavior.
- `accessibility`: Add choice navigation and Details body exits SHALL be deterministic for keyboard and D-pad input.
- `shortlist-import`: Add main and Advanced choices SHALL be traversable before activation.
- `movie-details`: the active Details body SHALL not trap focus after navigation reaches a vertical scroll or control boundary.

## Impact

This change affects the navbar readiness markup, Add dialog focus controller, Details panel focus controller, readiness and dialog styles, and their unit, integration, accessibility, and geometry tests. It does not change vote tallying, import validation, provider data, request ownership, persistence, or external URLs.
