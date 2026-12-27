# Tasks

## 1. Establish Failing Reference Guards

- [x] 1.1 Add or update AAA-formatted unit guards for the six required reference files, the five-change order, RFC 2119 / RFC 8174 keywords, and no-human-verification rules; run `pnpm test:unit -- agents-guide.test.ts interface-reference-contracts.test.ts design-docs.test.ts` and observe the intended failures.
- [x] 1.2 Add or update paired-contract assertions for first-load TV focus, LG WebOS remote flow, transparent Add-dialog text, selector-independent right-side Details, and complete gold focus geometry; run the focused unit guards and observe the intended failures.

## 2. Reconcile Reference Sources

- [x] 2.1 Update `AGENTS.md` with contributor ownership, reference-first dependencies, RFC 2119 language, Arrange-Act-Assert TDD, automated-only proof, and containerized browser commands; verify `pnpm test:unit -- agents-guide.test.ts interface-reference-contracts.test.ts` passes.
- [x] 2.2 Update `PRODUCT.md` and `README.md` with the product behavior and command contracts established by this change; verify `pnpm test:unit -- design-docs.test.ts interface-reference-contracts.test.ts` passes.
- [x] 2.3 Update `DESIGN.md` and `.impeccable/design.json` together for the approved focus, modal, and Details geometry recipes; verify `pnpm test:unit -- design-docs.test.ts impeccable-detect.test.ts` passes.
- [x] 2.4 Review `.impeccable/config.json` and add an ignore only when required, with a recorded reason; verify `pnpm test:unit -- impeccable-detect.test.ts` passes and no unexplained ignore is added.

## 3. Validate Reference Completion

- [x] 3.1 Run `pnpm test:unit` and verify all repository and design guards pass.
- [x] 3.2 Run `pnpm exec openspec validate update-interface-reference-contracts --strict` and verify strict validation passes.
- [x] 3.3 Run `pnpm exec openspec status --change "update-interface-reference-contracts"` and verify all required artifacts are complete before any dependent implementation starts.

