# Proposal

## Why

On an LG OLED48C1PSA (2021, webOS TV 6.x) the Add movies dialog opens, but its Search by title and Advanced imports choices do nothing and the remote Back key cannot leave the dialog. The shipped bundle calls `Array.prototype.at()`, which Chromium 79 and other engines older than Chromium 92 lack. The resulting `TypeError` aborts every screen transition in `BoardDialogController`. The project declares no minimum browser engine, and every automated suite runs in a modern Chromium, so the gap shipped unnoticed. LG documents webOS TV 6.x as Chromium 79 (`Chrome/79.0.3945.79`), and the product targets TV use, so Chromium 79 becomes the supported floor.

## What Changes

- Declare Chromium 79 (webOS TV 6.x) as the minimum supported browser engine in the reference contracts (`PRODUCT.md`, `README.md`, `DESIGN.md`, `.impeccable/design.json`).
- Build the client bundle for a `chrome79` target, so syntax newer than the floor (optional chaining, nullish coalescing) is lowered and stylesheet shorthands such as `inset` are expanded.
- Remove runtime APIs above the floor from application code: `Array.prototype.at()` (5 call sites) and `Element.prototype.replaceChildren()` (19 call sites).
- Give the CSS features above the floor a baseline-safe equivalent with no visual change in modern engines:
  - the focus indicator currently selected only by `:focus-visible`;
  - spacing that relies on `gap` inside flex containers;
  - poster and media boxes sized only by `aspect-ratio`.
- Add automated proof that the built site stays inside the floor:
  - a bundle guard that parses the shipped JavaScript and CSS and rejects syntax, APIs, and selectors or properties above Chromium 79;
  - regression tests that run the Add dialog, Details, and title-search flows with the post-79 APIs removed.
- Fix the reported defect: in the Add dialog, Enter on a choice advances to its screen, and the remote Back key returns one level and closes the dialog at the root.

## Capabilities

### New Capabilities
- `browser-compatibility`: The minimum supported browser engine, how the build targets it, which language, DOM, and CSS features application code may rely on, which progressive enhancements may degrade, and how automation proves the shipped site works on that engine.

### Modified Capabilities
None. The existing requirements in `spatial-navigation`, `title-search`, and `accessibility` already describe the intended behavior. This change makes that behavior hold on the declared engine floor, and the new capability owns that guarantee.

## Impact

- **Build configuration:** `astro.config.mjs` (Vite `build.target` and `build.cssTarget`).
- **Scripts:** `src/scripts/board-dialog.ts`, `src/scripts/board-page.ts`, `src/scripts/details-panel-controller.ts`, `src/scripts/dom.ts`, and every module that calls `replaceChildren()`.
- **Styles:** `src/styles/layout.css` and `src/styles/components.css` (focus selector, flex spacing, `aspect-ratio` fallbacks).
- **Reference documents:** `PRODUCT.md`, `README.md`, `DESIGN.md`, `.impeccable/design.json`.
- **Tests:**
  - a new unit guard over `dist/`;
  - new integration regressions under jsdom with the post-79 APIs removed;
  - an accessibility-suite regression in the pinned Playwright Chromium with the same APIs removed through an init script.
- **Dependencies and deployment:** no new runtime dependency. `@babel/parser` is already present transitively; the guard may add it as an explicit dev dependency. GitHub Pages deployment is unchanged.
- **Not covered:** engines older than Chromium 79 (webOS TV 5.x and earlier) and packaging as an installable webOS app.
