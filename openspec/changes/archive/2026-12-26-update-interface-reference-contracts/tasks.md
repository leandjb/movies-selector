# Tasks

## 1. Reference Guards and TDD Baseline

- [x] 1.1 Add failing Arrange-Act-Assert unit guards for the five-change order, Impeccable-first sequence, RFC 2119 references, footerless shell contract, squircle recipes, complete-focus recipe, and Docker-only browser policy; verify the focused guard tests fail for the intended contract mismatches.
- [x] 1.2 Add failing repository guards for Playwright package version `1.66.0`, the matching `mcr.microsoft.com/playwright:v1.66.0-noble` image, and the absence of host `playwright install` commands; verify the guards fail against the current references.
- [x] 1.3 Add a failing Compose contract test for a dedicated browser-test path that requires no host Chromium; verify the test fails before the environment update.

## 2. Paired Reference Contracts

- [x] 2.1 Update `AGENTS.md` with the five-change dependency order, Impeccable-first rule, Docker-only browser policy, and final cleanup coverage invariant; verify `pnpm test:unit -- tests/unit/agents-guide.test.ts` passes.
- [x] 2.2 Update `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, and `.impeccable/config.json` with the footerless shell, simplified controls, two-tab Details, source action, squircle-inspired progressive shape, and complete focus recipe; verify design-document and paired-Impeccable unit guards pass.
- [x] 2.3 Update `README.md` to remove host Playwright install guidance and document the pinned Docker browser command; verify the command and documentation guard passes.

## 3. Reproducible Browser Environment

- [x] 3.1 Pin `playwright` to `1.66.0` in `package.json` and update the lockfile; verify a frozen install succeeds from the Docker toolchain.
- [x] 3.2 Add the dedicated Playwright `1.66.0-noble` Compose browser service or target and remove `playwright install --with-deps` from the default Docker test image; verify `docker compose config` and focused Compose guards pass.
- [x] 3.3 Update CI to use `mcr.microsoft.com/playwright:v1.66.0-noble` for all Chromium-backed suites and update the CI guard tests; verify the workflow guard passes.

## 4. Contract Integration Proof

- [x] 4.1 Run `pnpm exec openspec validate update-interface-reference-contracts --strict`; verify the change passes with no strict warnings.
- [x] 4.2 Run the focused reference, design, environment, and Compose unit tests; verify every focused scenario is green.
- [x] 4.3 Build the site and run `pnpm exec impeccable detect dist`; verify zero unexplained findings.
- [x] 4.4 Run `pnpm exec astro check`, the Dockerized browser suite, and the complete unit and integration suite; verify all commands exit successfully without host browser installation.

## Workflow follow-up

- Archive this change after its reference contracts and automated guards are green.
- Start `polish-minimal-board-shell` only after this change is complete.
