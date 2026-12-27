# Tasks

## 1. Encode Failing WebOS and Glass Behavior

- [x] 1.1 Add AAA unit cases for standardized and numeric LG WebOS Enter, arrows, and Back normalization; run `pnpm test:unit` and observe the intended failures.
- [x] 1.2 Add AAA integration scenarios for **WebOS Enter advances**, **WebOS directional keys traverse results**, and **WebOS Back returns one level**; run `pnpm test:integration -- title-search.test.ts spatial-navigation.test.ts` and observe the intended failures.
- [x] 1.3 Add a Chromium scenario for **WebOS remote adds a search result** and a style scenario for **Add dialog text is translucent**; run `docker compose run --rm browser-test` and observe the intended failures.

## 2. Implement Remote Key Compatibility

- [x] 2.1 Implement one deterministic remote-key normalizer for key names and numeric WebOS values; verify the focused unit tests pass.
- [x] 2.2 Route BoardDialog and title-search listeners through the normalizer while preserving input ownership, submit guards, cancellation, and focus return; verify `pnpm test:integration -- title-search.test.ts spatial-navigation.test.ts` passes.
- [x] 2.3 Refactor repeated modal key branches to the shared action path and verify the complete no-pointer Add flow remains green.

## 3. Remove Nested Opaque Text Plates

- [x] 3.1 Remove opaque nested backgrounds from Add-dialog title and choice-label text while retaining the parent glass pane and AA contrast; verify the focused browser glass and contrast tests pass in `docker compose run --rm browser-test`.
- [x] 3.2 Update paired design or detector assertions only where the approved reference recipe changed; verify `pnpm test:unit -- design-docs.test.ts impeccable-detect.test.ts` passes.

## 4. Verify the Add Dialog Change

- [x] 4.1 Run `pnpm exec astro check` and `pnpm build`; verify both commands pass.
- [x] 4.2 Run `pnpm test:unit`, `pnpm test:integration`, and `docker compose run --rm browser-test`; verify all levels pass.
- [x] 4.3 Run `pnpm exec openspec validate simplify-add-dialog-controls --strict` and verify the change passes strict validation.

