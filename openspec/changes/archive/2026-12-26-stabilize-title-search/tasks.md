# Tasks

## 1. Focus and boundary tests

- [x] 1.1 Add failing integration tests with explicit `// Arrange`, `// Act`, and `// Assert` phases for 1, 2, 6, and 8 results, last-result ArrowDown to Back, Back ArrowUp to the last result, and Escape to the editable input; run the focused tests and observe the intended failures.
- [x] 1.2 Add failing focus tests for loading, no results, request failure, no-identity, duplicate, full board, keyless, timeout, and added result; run them and observe the failures.
- [x] 1.3 Add failing Chromium keyboard tests for Enter, Tab, ArrowUp/ArrowDown, Escape/Back, visible focus, Add-trigger return, and new-card focus; run them and observe the failures.

## 2. Search focus state

- [x] 2.1 Implement the explicit focus matrix while results are temporarily disabled; verify every non-add outcome returns focus to the selected result.
- [x] 2.2 Implement result-list boundary movement into Back and from Back into the final result; verify 1, 2, 6, and 8-result integration tests pass.
- [x] 2.3 Restore focus to Search/Retry or the input for pre-result failures and no-results states; verify focus and live-status tests pass.
- [x] 2.4 Preserve Add-trigger focus when the dialog closes and new-card focus when a result is added; verify browser and integration tests pass.

## 3. Plain English and network behavior

- [x] 3.1 Replace technical visitor copy with approved plain-English search messages; verify copy guard and integration assertions pass.
- [x] 3.2 Route query and selected-identity requests through the global coordinator; verify stale query and repeated Enter cannot update UI or add twice.
- [x] 3.3 Preserve the 60-character query and eight-result ceilings; verify unit normalization and bounded-render tests pass.

## 4. Accessibility and documentation

- [x] 4.1 Run focused title-search Chromium tests and verify result, loading, error, duplicate, and keyless states have zero axe violations.
- [x] 4.2 Update `DESIGN.md` and `.impeccable/design.json` search navigation from row-only movement to result/Back boundary behavior; verify design and detector guards pass.

## 5. Integration verification

- [x] 5.1 Run `pnpm exec astro check` and verify strict TypeScript passes.
- [x] 5.2 Run focused title-search unit, integration, and a11y selectors and verify they pass.
- [x] 5.3 Run `pnpm test:unit && pnpm test:integration && pnpm test:a11y` and verify all levels pass.
- [x] 5.4 Run `pnpm exec openspec validate stabilize-title-search --strict` and verify strict validation passes.

## Workflow follow-up

- Apply after `update-reference-contracts` and `coordinate-network-requests`.
- Complete before the final `prune-obsolete-tests` change.
