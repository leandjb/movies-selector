# Tasks

## 1. Reference contract tests

- [x] 1.1 Add failing unit guards with explicit `// Arrange`, `// Act`, and `// Assert` phases for the reference-first module order, approved route model, synchronized product/design terms, English-only UI copy, and no application-authored emoji, then run the focused guard tests and observe the intended failures.
- [x] 1.2 Add a failing guard for invalid or missing reference paths in `AGENTS.md`, run it, and verify it fails before any reference update.
- [x] 1.3 Add a failing guard that detects an emoji in authored Astro, TypeScript, CSS, or design recipes while allowing remote metadata fixtures, run it, and verify the intended failure with the current authored emoji.

## 2. Contributor and product references

- [x] 2.1 Update `AGENTS.md` with the seven-change dependency order, reference-first rule, English-only artifacts, no-emoji UI rule, plain-language copy rule, TDD/AAA requirements, automated-only acceptance, and final evidence-based cleanup rule; verify `pnpm exec vitest run tests/unit/agents-guide.test.ts` passes.
- [x] 2.2 Update `PRODUCT.md` to describe the one-board UI, full Details side panel, redirect-only legacy route, deterministic Colombia fallback, global request coordination, and seeded Star Wars prequel trilogy; verify the product-reference guard passes.
- [x] 2.3 Update `README.md` architecture, route, local-storage, network, test-map, and module-flow descriptions; verify repository and documentation guards pass.

## 3. Design references

- [x] 3.1 Update `DESIGN.md` to define the single sticky status bar, readiness slider, larger text-first controls, consistent Close control, bounded panel scroll, compact footer, English copy, and no-emoji rule; verify the focused design-doc tests pass.
- [x] 3.2 Update `.impeccable/design.json` with matching component recipes and narrative rules, then verify token/component guard tests pass.
- [x] 3.3 Update `.impeccable/config.json` only when a detector exception is required, record a concrete reason for each entry, and verify `pnpm exec impeccable detect dist` has no unexplained finding after a build.

## 4. Focused verification

- [x] 4.1 Run `pnpm exec vitest run tests/unit/agents-guide.test.ts tests/unit/design-docs.test.ts` and verify all reference contracts pass.
- [x] 4.2 Run `pnpm exec astro check` and verify strict TypeScript remains green.
- [x] 4.3 Run `pnpm exec openspec validate update-reference-contracts --strict` and verify the change validates strictly.

## 5. Integration verification

- [x] 5.1 Run `pnpm test:unit` and verify all unit, documentation, build-output, and repository guards pass without manual checks.
- [x] 5.2 Run `pnpm build && pnpm exec impeccable detect dist` and verify the reference update produces a clean build and design scan.

## Workflow follow-up

- Apply this change first.
- Complete this change before proposing implementation tasks from dependent runtime changes.
- Archive only after all dependent product and design references have been implemented and synchronized with the final shipped behavior.
