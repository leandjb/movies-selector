# Tasks

## 1. Add failing CORS regression coverage

- [x] 1.1 Add failing Arrange/Act/Assert unit cases in `tests/unit/metadata-imdb.test.ts` for the exact `proxy.cors.dev` outer URL, the fixed IMDb suggestion upstream, encoded title-id path handling, and preservation of IMDb normalization; verify red with `pnpm test:unit -- metadata-imdb.test.ts`.
- [x] 1.2 Add failing Arrange/Act/Assert resolver cases in `tests/unit/metadata-resolve.test.ts` that record request options and prove TMDB-first ordering, no TMDB request in a keyless build, `credentials: "omit"` on the IMDb transport, no custom headers, no direct IMDb outer request, bounded 429 behavior, and no fallback retry for non-429 transport failures; verify red with `pnpm test:unit -- metadata-resolve.test.ts`.
- [x] 1.3 Extend the shared test network model in `tests/support/world.ts` to decode a fixed `proxy.cors.dev` URL into the existing IMDb fixture, and update MSW/Playwright test handlers to accept that outer host; add Arrange/Act/Assert integration assertions to `tests/integration/hydration.test.ts` proving TMDB failure hydrates through the transport and transport failure leaves placeholders; verify red with `pnpm test:integration -- hydration.test.ts`.
- [x] 1.4 Add an Arrange/Act/Assert Chromium regression test to `tests/a11y/smoke.test.ts` that uses the shipped board at the Pages-like base path, intercepts the transport response deterministically, hydrates an IMDb-only card, records all metadata requests, and fails if the direct IMDb origin is requested; verify red with `pnpm test:a11y -- smoke.test.ts`.
- [x] 1.5 Add failing Arrange/Act/Assert repository/build guards that scan generated keyed and keyless JavaScript for the approved outer transport, reject a direct outer IMDb fetch, verify the TMDB key appears only in TMDB request construction, and require transport attribution on board/details pages; verify red with the smallest affected unit and integration selectors.
- [x] 1.6 Run the combined targeted suite and capture the expected red result before changing production code: `pnpm test:unit -- metadata-imdb.test.ts metadata-resolve.test.ts` and the affected integration/a11y selectors; verify failures name the missing CORS transport or attribution contract rather than unrelated setup errors.

## 2. Implement the CORS-readable IMDb transport

- [x] 2.1 Implement the fixed IMDb upstream builder and `proxy.cors.dev` wrapper in `src/lib/metadata/imdb.ts`, preserving title/year/poster normalization and rejecting visitor-controlled host selection; verify the updated IMDb unit tests pass with `pnpm test:unit -- metadata-imdb.test.ts`.
- [x] 2.2 Update `src/lib/metadata/resolve.ts` so IMDb uses the transport URL with `credentials: "omit"`, the existing abort signal, no custom headers, the existing 429 policy, and no direct retry; verify source ordering, keyless behavior, request options, and four-request bounds with `pnpm test:unit -- metadata-resolve.test.ts`.
- [x] 2.3 Refactor shared constants and URL/request construction without changing the green contracts; verify `pnpm test:unit -- metadata-imdb.test.ts metadata-resolve.test.ts` remains green and `pnpm exec astro check` passes.

## 3. Wire integration and browser behavior

- [x] 3.1 Replace direct IMDb request fixtures in the shared MSW world with transport-request fixtures while retaining IMDb as the response authority; verify integration hydration, card fallback, details-page fallback, queue retry, and session compatibility with `pnpm test:integration`.
- [x] 3.2 Update the Playwright network fixture and CORS regression to serve the transport only, fail direct IMDb calls, and assert successful hydration plus honest placeholders on transport failure; verify `pnpm test:a11y -- smoke.test.ts keyboard.test.ts axe.test.ts`.
- [x] 3.3 Update or remove obsolete tests that name `v3.sg.media-imdb.com` as the outer browser request or assert "no proxy" behavior; verify no redundant direct-fetch expectation remains with `rg "v3\\.sg\\.media-imdb\\.com|No CORS proxy|no proxy"` over `src`, `tests`, and relevant specs.

## 4. Update attribution and documentation

- [x] 4.1 Add accessible provider credit text naming IMDb as the metadata source and `cors.dev` as the CORS transport, without restyling existing components; verify board and details DOM contract tests include the wording and `pnpm test:integration -- dom-contract.test.ts` passes.
- [x] 4.2 Update `PRODUCT.md` and `README.md` to describe TMDB-direct and IMDb-via-CORS-transport, keyless operation, request privacy, the fixed-host allowlist, and placeholder degradation; verify repository documentation guards and `pnpm test:unit` pass.
- [x] 4.3 Search tracked source, tests, and documentation for stale direct-browser and "no CORS proxy" claims; verify `rg "IMDb's suggestion endpoint as the direct fallback|No CORS proxy is ever used|MUST NOT route any details request through"` returns no obsolete current-system claim outside the archived history and this change record.

## 5. Verify the complete change automatically

- [x] 5.1 Run `pnpm exec openspec validate fix-metadata-cors-fallback --strict`; verify it passes with all four planning artifacts and every capability delta.
- [x] 5.2 Run `pnpm test:unit`, `pnpm test:integration`, `pnpm test:a11y`, and `pnpm exec astro check`; verify all commands pass with no manual browser step.
- [x] 5.3 Run `pnpm build`, then `pnpm exec impeccable detect dist`; verify the production bundle builds and the design detector passes.
- [x] 5.4 Run the full `pnpm test` and `git diff --check`; verify the combined automated suite and whitespace validation pass before the change is ready to review or archive.

## Workflow follow-up

- Archive the change only after implementation, strict validation, all automated gates, and any required review are complete.
- Verify the archived specs preserve the CORS-readable TMDB-first and IMDb-fallback contract.
