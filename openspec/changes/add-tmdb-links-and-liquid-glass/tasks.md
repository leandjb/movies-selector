# Tasks

Every behavior task follows red, green, refactor: write the failing test first and observe the failure, implement until it passes, then refactor with the suite green. Every test body is laid out as Arrange, Act, Assert with each phase marked by a comment. No task relies on a manual or visual check.

## 1. TMDB link grammar

- [ ] 1.1 Add failing unit tests in `tests/unit/links.test.ts` for TMDB link recognition (canonical, slug, locale, query and fragment, `/tv/`, `person` and foreign domains rejected, bare number rejected) and for ordered mixed extraction of IMDb and TMDB references; run `pnpm test:unit` and observe the failures
- [ ] 1.2 Implement `parseTitleRefs` and the TMDB link helpers in `src/lib/links.ts`, keeping `extractImdbIds` unchanged; verify `pnpm test:unit` passes, including the existing IMDb tests

## 2. Resolving a TMDB reference to an IMDb id

- [ ] 2.1 Add failing tests in `tests/unit/metadata-tmdb.test.ts` and `tests/unit/metadata-resolve.test.ts` for the `external_ids` URL, its normalizer (IMDb id present, null, empty, malformed), and a resolver method that issues one request, honors the 429 retry and timeout rules, and issues no request when keyless; run and observe the failures
- [ ] 2.2 Implement the `external_ids` builder and normalizer in `src/lib/metadata/tmdb.ts` and `resolveImdbId` in `src/lib/metadata/resolve.ts`; verify the tests pass

## 3. Credential validation

- [ ] 3.1 Update `tests/unit/config.test.ts` first: v3 key enables TMDB and is trimmed, a v4 token and other shapes are keyless with a warning that omits the value, blank is keyless without a warning, and `PUBLIC_TMBD_API_KEY` triggers the misspelling warning; run and observe the failures
- [ ] 3.2 Implement the validation in `src/lib/config.ts`, log the warning once at load, and update `src/env.d.ts` and `.env.example` comments; verify `pnpm test:unit` and `pnpm exec astro check` pass

## 4. Shared add pipeline

- [ ] 4.1 Add failing unit tests in `tests/unit/board.test.ts` for `addIds`: order preserved, duplicates (including those shared with IMDb-added cards), invalid count, 9-card limit and skipped count, storage saved once, and `addFromText` behavior unchanged; run and observe the failures
- [ ] 4.2 Implement `addIds` in `src/lib/board.ts` and route `addFromText` through it; verify `pnpm test:unit` passes and the legacy-storage fixture test still passes
- [ ] 4.3 Add failing integration tests in `tests/integration/import.test.ts` (MSW doubles) for: a TMDB movie link creating the card of its IMDb id; a TMDB tv link; slug and locale links; TMDB and IMDb links as duplicates in both orders; a title with no IMDb id rejected with its message; a TMDB 404, 500, and timeout leaving the board unchanged; the progress toast and the disabled button while resolving; and a mixed batch keeping file order; run and observe the failures
- [ ] 4.4 Implement the asynchronous branch of the add pipeline in `src/scripts/board-page.ts` (resolution through the queue, order-preserving merge, per-link failure counted in the summary, IMDb-only text staying synchronous); verify the integration tests pass
- [ ] 4.5 Add failing integration tests for the keyless build: a TMDB link is rejected with the "needs a TMDB key" message and no TMDB request is made, and IMDb links still add and hydrate; implement the rejection and verify they pass
- [ ] 4.6 Add failing integration tests that a gist import (URL, bare id, username picklist) and a text file with mixed IMDb and TMDB lines add in order with one summary, that the 9-card limit applies, and that several TMDB links stay within the queue's concurrency bound; implement what is missing and verify they pass
- [ ] 4.7 Add failing integration tests that the paste input's label and placeholder mention IMDb and TMDB, and that the rejection message names both; update `src/components/AddLinkForm.astro` and the message text; verify the tests and `tests/integration/dom-contract.test.ts` pass

## 5. Details page

- [ ] 5.1 Add failing tests in `tests/integration/details-page.test.ts` for `?tmdb=movie-278` (resolves, then loads both sections), `?tmdb=tv-1396`, a keyless build (error state, back link, no TMDB request), a malformed reference, and `?id=` precedence; run and observe the failures
- [ ] 5.2 Implement the `tmdb` parameter in `src/scripts/details-page.ts`; verify the tests pass

## 6. Docker environment and credential documentation

- [ ] 6.1 Add failing unit tests for Compose configuration (`docker compose config --format json` when Docker is available, otherwise parsing `compose.yaml`): `dev` carries `PUBLIC_TMDB_API_KEY`, `preview` and `test` carry neither the variable nor a build argument, and `.env` is ignored by `.gitignore` and `.dockerignore`; run and observe the failures
- [ ] 6.2 Update `compose.yaml` so `dev` receives the variable from `.env` or the host shell; verify the tests pass
- [ ] 6.3 Add a failing case to `tests/compose/compose.smoke.test.ts` that starts `dev` with a throwaway 32-hex key in the process environment and proves the served bundle is TMDB-enabled, and that `preview` serves a keyless bundle; implement what is missing and verify `pnpm test:compose` passes
- [ ] 6.4 Add failing documentation tests (`tests/unit/`) that `README.md` and `.env.example` name `PUBLIC_TMDB_API_KEY`, `.env`, the `dev` service, the `TMDB_API_KEY` secret, and say to use the v3 key; that `ci.yml` maps the secret only in the production build job; then update `README.md` and `.env.example` and verify `pnpm test:unit` passes, including `no-secrets` and `ci-workflow`

## 7. Liquid glass

- [ ] 7.1 Add failing Chromium tests in `tests/a11y/` that reproduce the defect: computed backdrop filter on every pane kind (navbar, hero panel, control panel, movie card during and after `card-in`, modal dialog, toast, details section) and the sharp-edge blur proof on each; run `pnpm test:a11y` and record which pane kinds fail and why in the design's decision D7
- [ ] 7.2 Add failing unit tests in `tests/unit/` for the token rules (every tint stop alpha at most 0.5, blur at least 16px, ambient glow tokens present) and for `tokens-contrast` with the new backdrop factor; run and observe the failures
- [ ] 7.3 Add failing Chromium tests for the ground (local luminance variation on one line, vertical gradient still darkening and orange down the gutter) and the sheen (gradient layer present, exactly one backdrop filter per pane, no glass ancestor); run and observe the failures
- [ ] 7.4 Implement the ambient ground in `body::before`, the lighter tint with the backdrop brightness factor, and the sheen in `src/styles/glass.css` and `src/styles/tokens.css`, fixing the cause found in 7.1 for any pane kind that still fails; verify `pnpm test:unit` and the new `pnpm test:a11y` cases pass
- [ ] 7.5 Update `DESIGN.md` and `.impeccable/design.json` together with the token changes; verify `tests/unit/design-docs.test.ts` and `tests/unit/impeccable-detect.test.ts` pass, adding an entry with a recorded reason to `.impeccable/config.json` only if the detector reports a justified finding
- [ ] 7.6 Verify the fallbacks stay opaque: add Chromium cases for `prefers-reduced-transparency: reduce` and for disabled backdrop-filter support over every pane kind, including contrast at AA; make them pass
- [ ] 7.7 Re-run the full accessibility matrix at both viewports (`pnpm test:a11y`) and fix any contrast, axe, or keyboard regression the new styles cause

## 8. Final integration

- [ ] 8.1 Remove tests made redundant by this change (for example the single-link IMDb-only cases superseded by the mixed-link cases) in the same change, keeping each scenario of the specs covered; verify `tests/unit/spec-coverage` style guards still pass
- [ ] 8.2 Run `pnpm exec astro check`, `pnpm build`, `pnpm test`, and `pnpm exec openspec validate add-tmdb-links-and-liquid-glass --strict`; verify all exit with status 0
- [ ] 8.3 Run `docker compose run --rm test` and `pnpm test:compose`; verify both exit with status 0

## Workflow follow-up

- Set the `TMDB_API_KEY` repository secret to the v3 API key before the first production build after merge.
- Archive the change after the project's review requirements are satisfied.
