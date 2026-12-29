# Design

## Context

See `proposal.md` (Why) for the defect and the choice of Chromium 79 as the floor. These facts shape the approach:

- **Toolchain.** Astro 7.5.3 bundles client scripts with Vite 8.4.5 (rolldown and the oxc transformer). Vite's default `build.target` is `baseline-widely-available`, roughly Chrome 107+. Vite lowers syntax to the target but never adds polyfills for runtime APIs. CSS is minified by `lightningcss`, which honors `build.cssTarget` (defaults to `build.target`).
- **Verified during exploration.**
  - `transformWithOxc(..., { target: "chrome79" })` lowers `?.` and `??` and keeps public and private class fields, which Chromium 79 supports.
  - `lightningcss` with a Chrome 79 target expands `inset` into `top/right/bottom/left`.
  - `lightningcss` does not touch `:focus-visible`, flex `gap`, `aspect-ratio`, or `scrollbar-width`.
- **The published bundle today** (`index.astro_astro_type_script_index_0_lang.CMoCDq2j.js`, the same in `dist/` and on GitHub Pages):
  - 193 optional-chaining nodes and 118 nullish-coalescing nodes;
  - 5 `.at(-1)` calls: `board-dialog.ts` ×3, `board-page.ts` ×1, `details-panel-controller.ts` ×1;
  - 19 `replaceChildren` calls: `board-page.ts` ×10, `watch-panel-controller.ts` ×4, `cards.ts` ×3, `country-selector-controller.ts` ×2.
- **Shipped CSS features above Chromium 79:**
  - `inset` ×7 (Chromium 87);
  - one `html :focus-visible` focus rule, the only focus indicator (Chromium 86);
  - 26 flex or inline-flex rules that use `gap` (Chromium 84), 4 of them wrapping: `.menu__badges`, `.gist`, `.details-panel__chips`, `.watch-availability__chips`;
  - `aspect-ratio` ×7 (Chromium 88): `.menu__poster-wrap` (fluid, `2 / 3` and `16 / 7` in Mobile landscape), `.winner-hero__poster` (96px wide), `.winner-row__thumb` (2.4rem wide);
  - `scrollbar-width` ×4 (Chromium 121, enhancement only).
- **Test layers.**
  - Unit tests reach a keyless production build through `inject("builtSite")`.
  - Integration tests import TypeScript sources into Node and drive a JSDOM: `Array` comes from the Node realm, and `Element` comes from the JSDOM realm.
  - Accessibility tests run the built site in the pinned Playwright Chromium (`mcr.microsoft.com/playwright:v1.66.0-noble`), which cannot emulate an older engine.
  - `tests/unit/spec-coverage.test.ts` maps scenario titles to test names, so each new scenario needs a test whose name contains its title.

## Goals / Non-Goals

**Goals:**
- Make the shipped site work on Chromium 79 with the fewest moving parts, and fail the build-output tests whenever it drifts above that floor.
- Keep rendering in modern engines identical, so no existing geometry, contrast, theme, or keyboard assertion changes and no restyle happens.

**Non-Goals:**
- Running tests in a real Chromium 79 binary or on an emulator. Static guards plus API-removal regressions stand in for it.
- General polyfilling (core-js or similar) and support for engines below 79.
- Changing tokens, component recipes, or visual design. Only the engine floor is added to the reference documents.

## Decisions

### D1. The build lowers syntax; source keeps modern syntax
- **Decision:** Set `vite.build.target = "chrome79"` and `vite.build.cssTarget = "chrome79"` in `astro.config.mjs`.
- **Why:** The 311 `?.` and `??` sites stay readable in strict TypeScript, and `inset` is expanded for free.
- **Alternatives rejected:**
  - Rewriting source to avoid post-79 syntax: large churn, with nothing that stops it from coming back.
  - A TypeScript `target` change: Astro and Vite strip types and ignore `tsc`'s target.
- **Check:** The bundle guard (D5) must first be seen failing against the current output, then pass.

### D2. Remove post-79 runtime APIs at the call sites; no global polyfills
- **Decision:**
  - Replace the five `.at(-1)` calls with index access (`list[list.length - 1]`).
  - Add a `replaceContent(parent, ...nodes)` helper to `src/scripts/dom.ts` (`textContent = ""` followed by `append(...)`; `append` has existed since Chromium 54). Route all 19 `replaceChildren` calls through it.
- **Why:** Two APIs and 24 call sites are cheaper and clearer than a polyfill.
- **Alternatives rejected:** Patching `Array.prototype` or `Element.prototype`. That mutates shared globals, hides the floor from the guard, and leaks into the JSDOM and Node realms in tests.

### D3. The focus indicator gets a detected fallback, not a selector rewrite
- **Decision:**
  - A small class, `EngineFallbacks` in `src/scripts/engine-fallbacks.ts`, is constructed with the injected `document`.
  - It probes `document.querySelector(":focus-visible")` inside `try`/`catch`. Chromium 79 throws `SyntaxError` there.
  - On failure it sets `data-focus-fallback` on `<html>`.
  - CSS keeps `html :focus-visible { ... }` unchanged and adds a separate rule, `html[data-focus-fallback] :focus { ... }`, with the identical declarations. It must be a separate rule: a selector list that contains `:focus-visible` is dropped whole on 79.
- **Why:**
  - Modern engines never get the attribute, so they render exactly as before (spec: Modern engines render identically).
  - On 79 every focused element shows the ring, which is right for a D-pad-first TV.
- **Alternatives rejected:**
  - `:focus` plus a `:focus:not(:focus-visible)` reset: the reset has higher specificity than component box-shadows and cannot restore them exactly.
  - `@supports not selector(:focus-visible)`: `selector()` itself only arrived in Chromium 83.
  - Tracking input modality on keydown/pointerdown in every engine: it changes modern behavior on programmatic first-load focus.
- **Check:**
  - The unit guard requires the two declaration blocks to be identical.
  - An integration test injects a document whose `querySelector` rejects `:focus-visible` and asserts the attribute.
  - An accessibility test sets the attribute and asserts the full four-side ring geometry.

### D4. Flex gap and aspect-ratio get floor-only fallbacks with the same spacing and geometry
- **Flex gap decision:**
  - `EngineFallbacks` also detects flex `gap`. It measures a detached column flex probe with `row-gap: 1px` and two empty children: `scrollHeight === 1` means supported.
  - On failure it sets `data-flex-gap-fallback` on `<html>`.
  - Each of the 26 flex rules gets a scoped fallback that uses the same gap token:
    - non-wrapping rows: `html[data-flex-gap-fallback] .x > :not([hidden]) ~ :not([hidden]) { margin-left: <gap> }`, or `margin-top` for column direction;
    - the four wrapping containers: children get `margin-right`/`margin-bottom: <gap>`, and the container gets the matching negative margins.
  - Modern engines never match these rules.
- **Flex gap alternatives rejected:**
  - Replacing `gap` with margins everywhere: this changes modern rendering in hidden-child and wrap edge cases.
  - Converting the containers to grid: a restyle risk across 26 components.
- **Aspect-ratio decision:** Use `@supports not (aspect-ratio: 1 / 1)`, which Chromium 79 evaluates correctly. Inside it:
  - fixed-width boxes get explicit heights (`.winner-hero__poster` 144px, `.winner-row__thumb` 3.6rem);
  - `.menu__poster-wrap` uses `position: relative; height: 0; padding-top: 150%` (or `43.75%` in the Mobile landscape query), with the poster absolutely filling it.
- **Detection timing:** Detection runs once, before `mountBoardPage` renders, so no flash appears on the floor engine.

### D5. A static guard over the build output is the primary proof
- **Decision:** A new unit test, `tests/unit/engine-baseline.test.ts`, reads `inject("builtSite")`.
  - **JavaScript:** It parses every `.js` file with `@babel/parser` (added as an explicit dev dependency; today it is only transitive). It walks the AST and fails on:
    - `OptionalMemberExpression`, `OptionalCallExpression`;
    - `??`, `??=`, `||=`, `&&=`;
    - `ClassPrivateMethod`, `StaticBlock`;
    - top-level `await`;
    - member calls whose property is on the prohibited API list in the spec.
  - **CSS:** It parses every `.css` file with `lightningcss` and fails on:
    - an `inset` declaration;
    - a focus ring reachable only through `:focus-visible`, `:is()`, `:where()`, or `:has()`;
    - a flex rule with `gap` but no fallback rule for the same selector;
    - an `aspect-ratio` use without a matching fallback.
  - It also includes a fixture case proving that each rule rejects a known-bad sample, so the guard cannot pass vacuously.
- **Why:** This is the only proof that reaches syntax. No suite can run Chromium 79, and modern engines parse everything.
- **Alternatives rejected:**
  - `eslint-plugin-compat` with browserslist: a new lint toolchain, and it checks source rather than shipped output.
  - A Chromium 79 container: it does not fit the pinned Playwright image policy, and the image is unmaintained.

### D6. Behavioral regressions remove post-79 APIs in two realms
- **Integration (JSDOM):**
  - A helper in `tests/support/` deletes `Element.prototype.replaceChildren` from the JSDOM window for the whole test.
  - Because `Array` comes from the Node realm, the helper swaps `Array.prototype.at` for `undefined` only around the synchronous key dispatch in the Act phase and restores it in `finally`. This keeps Vitest and MSW internals working.
  - The test collects uncaught listener errors through a JSDOM `VirtualConsole` (`jsdomError`) and a window `error` listener.
- **Accessibility (Playwright):** `page.addInitScript` deletes both APIs before the page module runs, `page.on("pageerror")` collects errors, and the flow uses only arrow, Enter, and Back (keyCode 461).
- **Why two layers:** The JSDOM tests pin the exact controller transitions. The Chromium test proves the real built bundle in a browser.

### D7. Reference documents state the floor
- **Decision:**
  - `PRODUCT.md` (Platform/Operating Context) and `README.md` gain a Browser support statement: Chromium 79, webOS TV 6.x, `Chrome/79.0.3945.79`, older engines unsupported.
  - `DESIGN.md` and `.impeccable/design.json` (`focusRecipe`) record that the focus ring has a floor fallback with identical declarations, and that `scrollbar-width` and `corner-shape` are enhancement-only.
  - No token values change.
  - `tests/unit/interface-reference-contracts.test.ts` or the new guard asserts the statements.

## Risks / Trade-offs

- **[Risk]** A future change adds a post-79 API that is not on the guard's list. → The list lives in one exported constant in `tests/support/engine-baseline.ts`, shared by the bundle guard and the JSDOM and Playwright removal helpers, so extending the floor contract is a one-line change that all three layers enforce.
- **[Risk]** The oxc lowering emits helper imports (for example `@oxc-project/runtime`) that need a newer engine. → The guard parses the final chunk, including inlined helpers. The exploration showed no helpers for `?.` or `??`.
- **[Risk]** On the floor, the flex-gap margin fallback differs from `gap` when children are `display: none` through a class rather than `[hidden]`. → This only affects Chromium < 84. The spacing token is the same. Containers that toggle visibility by class SHALL use `[hidden]` or carry an explicit fallback selector, and the guard checks that each flex `gap` rule has its fallback.
- **[Risk]** On 79 the focus ring also shows after Magic Remote pointer clicks. → This is acceptable for a TV and matches the D-pad-first product. Modern engines are unaffected.
- **[Trade-off]** Without a real 79 engine, CSS fallback rendering is proven only structurally (guard) and by forcing the fallback attributes in modern Chromium. Real-TV confirmation stays possible, but completion must not depend on it.

## Migration Plan

1. Land the reference-document updates first, as AGENTS.md requires.
2. Land the guard and the regressions red, then the build target, API removals, and CSS fallbacks until they turn green.
3. The GitHub Pages workflow publishes as before. Rollback is a revert of the change: no data, storage key, or URL changes.
