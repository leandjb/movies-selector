# Tasks

## 1. Regression Contracts and Red Tests

- [x] 1.1 Add failing Arrange-Act-Assert DOM and integration assertions for exactly one `#show-winner` control, disabled `X votes left` state, enabled `Show winner` state, and absence of `#readiness` and `#readiness-status`; run the focused tests and verify the current markup fails the intended contract.
- [x] 1.2 Add failing Arrange-Act-Assert unit tests for Add main and Advanced Up/Down navigation, focus-only movement, clamped boundaries, and Enter activation; run the focused dialog-controller test and verify the current controller fails.
- [x] 1.3 Add failing Arrange-Act-Assert unit and integration tests for Details Enter-to-tab entry, last-control Down to the source action, lower-scroll Down to the source action, source Up return, and active-tab preservation; run the focused Details tests and verify the current boundary behavior fails.
- [x] 1.4 Add failing Dockerized Playwright scenarios for Add Arrow navigation and Details vertical-boundary escape after opening with Enter; run the focused scenarios in `mcr.microsoft.com/playwright:v1.66.0-noble` and observe the intended failures.

## 2. Single Readiness and Winner Control

- [x] 2.1 Replace the readiness wrapper, status child, and nested winner button with one native `#show-winner` button plus the separate live status; update shared styles and focused DOM/theme tests; verify the incomplete and complete states retain fixed geometry and required contrast.
- [x] 2.2 Update topbar rendering to switch one button between disabled remaining-vote text and enabled `Show winner`; update spatial-zone filtering and the topbar tests; verify vote-control focus remains stable and the disabled control is omitted from the D-pad path.
- [x] 2.3 Preserve existing tally guards for disabled or programmatic activation and update integration cases for missing votes, empty board, winner reveal, close, and focus return; verify focused unit and integration winner suites pass.

## 3. Add Dialog Choice Navigation

- [x] 3.1 Add optional active-screen choice-group navigation to `BoardDialogController` with Up/Down focus movement, clamped boundaries, Enter pass-through, and input/result ownership checks; verify the controller unit scenarios pass.
- [x] 3.2 Declare the Add main and Advanced choice groups and keep Back/Escape route generations and focus-return targets unchanged; verify integration tests navigate Search or Advanced and all three Advanced routes with arrows only.
- [x] 3.3 Run focused Add dialog integration tests and Dockerized Playwright keyboard tests for Enter, arrows, activation, Escape/Back, visible focus, and return focus; verify no title-search, Gist, direct-link, or result-list route loses coverage.

## 4. Details Scroll and Boundary Navigation

- [x] 4.1 Extend `DetailsPanelController` so Down from the last visible body control or the lower static-scroll boundary focuses the visible fixed source action, while a missing source falls back to the active tab; verify the new unit scenarios pass.
- [x] 4.2 Add the reverse Up path from the source action to the last visible body control or body focus level and preserve lateral, Escape, Back, and country-popover cancellation priority; verify focused controller tests pass.
- [x] 4.3 Run focused integration and Dockerized Playwright Details scenarios after Enter on Watch and About; verify arrow exits, source return, Back/Escape ascent, board scroll isolation, visible focus, and panel-open state pass at desktop and Mobile landscape.

## 5. Integration Proof

- [x] 5.1 Run `pnpm exec openspec validate fix-winner-and-focus-navigation --strict`; verify the change passes with no warnings.
- [x] 5.2 Run focused readiness, dialog, Details, theme, integration, and repository guard suites; verify every focused scenario is green.
- [x] 5.3 Run `pnpm exec astro check`, build, `pnpm exec impeccable detect dist`, and the complete unit and integration suites; verify every command exits successfully.
- [x] 5.4 Run the complete Dockerized browser/a11y suite in `mcr.microsoft.com/playwright:v1.66.0-noble`; verify the new TV focus surfaces and all existing keyboard flows pass.

## Workflow follow-up

- Apply this change with `/openspec-apply-change fix-winner-and-focus-navigation`.
- Archive the change only after the complete automated proof is green.
