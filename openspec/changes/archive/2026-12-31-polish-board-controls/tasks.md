# Tasks

## 1. Preconditions

- [x] 1.1 Confirm that `update-agent-guide-and-toolchain` is archived. Verify with `pnpm exec openspec list --json` and with `pnpm exec openspec validate polish-board-controls --strict`.

## 2. Design-System Recipe Rule

- [x] 2.1 Write `tests/unit/interactive-recipes.test.ts` (Arrange-Act-Assert). It SHALL assert that every interactive element in the rendered board, Details, and modal markup resolves to `--well`, and that every informational element in design D1 resolves to `--control-fill` with no `tabindex` and no pointer cursor. Verify that `pnpm test:unit -- interactive-recipes` fails.
- [x] 2.2 Update `src/styles/components.css` and `src/styles/layout.css` to apply the design D1 mapping without adding tokens. Verify that `pnpm test:unit -- interactive-recipes` passes.
- [x] 2.3 Extend the pixel-sampled contrast and theme suites to cover both recipes and the readiness passive state. Verify with `docker compose run --rm browser-test`.
- [x] 2.4 Reconcile `DESIGN.md` (component recipes, the Secondary/Primary sections, and the recipe rule) and `.impeccable/design.json` (paired recipes) together. Add any detector exception to `.impeccable/config.json` with a reason. Verify that `pnpm test:unit -- design-docs impeccable-detect interface-reference-contracts` passes.

## 3. Voters Control

- [x] 3.1 Add integration tests in `tests/integration/voting.test.ts` (Arrange-Act-Assert). They SHALL assert the visible label `VOTERS`, the names "Set the number of voters", "Fewer voters", and "More voters", the absence of any budget dialog, and an immediate trim when lowering below the allocation. Update `tests/integration/session-compat.test.ts` to expect "Voters reset to 16 and extra votes were removed." Verify that `pnpm test:integration -- voting session-compat` fails.
- [x] 3.2 Update `src/components/BudgetControl.astro` and the migration toast in `src/scripts/board-page.ts`. Verify that `pnpm test:integration -- voting session-compat` passes.
- [x] 3.3 Add an accessibility geometry case. The voter stepper buttons SHALL match the rail stepper buttons in size, radius, fill, and border at 1366x768, 1920x1080, and 2560x1440. Verify with `docker compose run --rm browser-test`.

## 4. Symmetric Bars and Brand

- [x] 4.1 Add accessibility geometry cases at 1280x720, 1440x900, 1920x1080, 2560x1080, and 3440x1440. They SHALL assert that the top bar and the rail report equal outer width, that each region's control group is centered within 1px, and that the brand renders in the Title style on one line. Verify that they fail in `docker compose run --rm browser-test`.
- [x] 4.2 Update `src/components/Navbar.astro`, `src/components/CommandRail.astro`, and the layout rules per design D3. Apply the Title style to `.brand__name`. Verify with `docker compose run --rm browser-test` and `pnpm test:unit -- topbar`.

## 5. Integration Check

- [x] 5.1 Run `pnpm test`, `docker compose run --rm browser-test`, and `docker compose run --rm e2e`. Verify that all exit zero and that `pnpm exec impeccable detect dist` reports no new findings.

## Workflow follow-up

- Archive the change, then start `stabilize-board-geometry`.
