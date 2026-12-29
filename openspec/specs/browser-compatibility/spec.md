# Browser Compatibility Specification

## Purpose

Defines the minimum browser engine The Shortlist supports, the build and feature boundaries that keep the shipped site inside it, and the automated proof that keyboard and TV remote flows work on that engine.

## Requirements

### Requirement: Chromium 79 is the supported engine floor
The site SHALL support Chromium 79, the web engine LG documents for webOS TV 6.x (`Chrome/79.0.3945.79`), and every later Chromium. `PRODUCT.md` and `README.md` SHALL state this floor and its webOS TV 6.x reference. Engines older than Chromium 79 are out of scope.

#### Scenario: Reference documents state the floor
- **WHEN** an automated guard reads `PRODUCT.md` and `README.md`
- **THEN** both name Chromium 79 as the minimum supported engine and identify webOS TV 6.x as its reference platform

#### Scenario: Older engines are out of scope
- **WHEN** a contributor reads the browser support statement
- **THEN** it states that engines older than Chromium 79 are not supported

### Requirement: Shipped JavaScript parses on the engine floor
Every JavaScript file in the built site SHALL use only syntax that Chromium 79 parses. Optional chaining, nullish coalescing, logical assignment, private methods, class static blocks, top-level await, and other syntax that requires a later engine MUST NOT appear in shipped output, even when the source code uses it.

#### Scenario: Built bundle contains no post-79 syntax
- **WHEN** an automated guard parses every JavaScript file under the build output
- **THEN** it finds no optional chaining, nullish coalescing, logical assignment, private method, class static block, or top-level await node

#### Scenario: Source syntax is lowered by the build
- **WHEN** application source uses optional chaining or nullish coalescing and the site is built
- **THEN** the shipped JavaScript expresses the same behavior with syntax Chromium 79 parses

### Requirement: Application code uses only runtime APIs available on the floor
Application code SHALL call only built-in JavaScript and DOM APIs that Chromium 79 provides. `Array.prototype.at`, `String.prototype.at`, `Element.prototype.replaceChildren`, `Object.hasOwn`, `structuredClone`, `Array.prototype.findLast`, `String.prototype.replaceAll`, `Promise.any`, `AbortSignal.timeout`, `AbortSignal.any`, `crypto.randomUUID`, and change-by-copy array methods MUST NOT be called by shipped code.

#### Scenario: Shipped code avoids post-79 APIs
- **WHEN** an automated guard scans the built JavaScript for the prohibited API list
- **THEN** it reports no call to any prohibited API

#### Scenario: A prohibited API is reintroduced
- **WHEN** a change adds a call to `Array.prototype.at` or `Element.prototype.replaceChildren` and the site is rebuilt
- **THEN** the guard fails and names the prohibited API

### Requirement: Shipped CSS keeps focus, spacing, and media geometry on the floor
Shipped CSS SHALL NOT depend on selectors or properties newer than Chromium 79 for focus visibility, spacing between controls, element placement, or media box size. In particular, `:focus-visible`, `:is()`, `:where()`, and `:has()` MUST NOT be the only selector for a focus indicator. Flex-container `gap`, `inset`, and `aspect-ratio` MUST have an equivalent that applies on the floor.

#### Scenario: Focus indicator applies without focus-visible support
- **WHEN** the shipped stylesheet is evaluated by an engine that rejects `:focus-visible`
- **THEN** a focused control still receives the complete 3px accent outline with its dark separation layer

#### Scenario: Placement does not rely on inset
- **WHEN** an automated guard reads the shipped CSS
- **THEN** no declaration uses the `inset` shorthand without longhand `top`, `right`, `bottom`, and `left` equivalents

#### Scenario: Flex spacing does not rely on flex gap
- **WHEN** an automated guard inspects shipped rules that set `display: flex` or `display: inline-flex` together with `gap`, `row-gap`, or `column-gap`
- **THEN** each such rule has a floor-safe spacing equivalent that produces the same spacing as `gap`

#### Scenario: Media boxes keep their ratio without aspect-ratio
- **WHEN** an engine that ignores `aspect-ratio` renders a card poster or a media crop
- **THEN** the box keeps its documented ratio (`2 / 3` for posters, `16 / 7` for the Mobile landscape crop) and does not collapse to zero height

### Requirement: Modern engines render identically
Floor-safe equivalents SHALL NOT change the rendered result in the pinned Playwright Chromium. The focus indicator SHALL keep its current pointer behavior there. Existing geometry, contrast, theme, and keyboard assertions SHALL pass unchanged.

#### Scenario: Existing browser suites stay green
- **WHEN** the accessibility, contrast, theme, glass, and keyboard suites run in the pinned Playwright Chromium after the change
- **THEN** they pass without changing any existing geometry, contrast, or focus assertion

#### Scenario: Pointer focus stays unmarked in modern engines
- **WHEN** a visitor clicks a button with a pointer in a modern engine that supports `:focus-visible`
- **THEN** the button does not show the keyboard focus outline, matching the behavior before the change

### Requirement: Enhancement-only features MAY degrade on the floor
Features that only refine appearance MAY have no effect on Chromium 79. Examples are `scrollbar-width`, `corner-shape`, and `backdrop-filter`, which already has an opaque fallback. Degradation MUST NOT hide focus, overlap or clip controls, collapse media boxes, or reduce text contrast below WCAG 2.2 AA.

#### Scenario: Thin scrollbars are unavailable
- **WHEN** Chromium 79 ignores `scrollbar-width: thin` on the carousel or a scroll list
- **THEN** the list still scrolls, snaps, and keeps every focused item fully visible

### Requirement: Remote flows work without post-79 APIs
The Add dialog, title search, and Details panel SHALL complete their keyboard and LG remote flows when post-79 built-in APIs are absent. Enter on a choice SHALL advance one screen. Back (keyCode 461) SHALL return one level, or close the dialog at its root, and restore focus. No uncaught error SHALL be raised.

#### Scenario: Add dialog advances without Array.prototype.at
- **WHEN** `Array.prototype.at` and `Element.prototype.replaceChildren` are absent and a visitor presses Enter on Search by title in the Add dialog
- **THEN** the search screen is shown, the title input receives focus, and no uncaught error is raised

#### Scenario: Advanced imports advance without Array.prototype.at
- **WHEN** `Array.prototype.at` and `Element.prototype.replaceChildren` are absent and a visitor presses Enter on Advanced imports
- **THEN** the advanced import routes are shown and the first route receives focus

#### Scenario: Remote Back leaves a subscreen without Array.prototype.at
- **WHEN** `Array.prototype.at` is absent, the Add dialog shows a subscreen, and the LG remote emits Back (keyCode 461)
- **THEN** the dialog returns one level and focus returns to the choice that opened the subscreen

#### Scenario: Remote Back closes the dialog at its root without Array.prototype.at
- **WHEN** `Array.prototype.at` is absent, the Add dialog shows its root choices, and the LG remote emits Back (keyCode 461)
- **THEN** the dialog closes and focus returns to Add movies

#### Scenario: Title search results render without replaceChildren
- **WHEN** `Element.prototype.replaceChildren` is absent and a title search returns results
- **THEN** the result rows render, Up from Search focuses the final result, and no uncaught error is raised

#### Scenario: Details Up from Source reaches the last control without Array.prototype.at
- **WHEN** `Array.prototype.at` is absent, Details shows an active body with visible controls, and a visitor presses Up while the Source action owns focus
- **THEN** the last visible control of the active body receives focus and no uncaught error is raised

#### Scenario: Real Chromium flow without post-79 APIs
- **WHEN** the built site runs in the pinned Playwright Chromium with `Array.prototype.at` and `Element.prototype.replaceChildren` removed before any page script runs
- **THEN** a visitor using only arrow, Enter, and Back keys can open Add movies, enter Search by title, return, enter Advanced imports, return, and close the dialog with no page error
