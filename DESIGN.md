---
name: The Shortlist
description: A liquid-glass shortlist over an orange dusk gradient for movie-night voting.
colors:
  ground-top: "#f97316"
  ground-mid: "#c2410c"
  ground-bottom: "#451a03"
  ground-glow-a: "rgba(255, 176, 72, 0.6)"
  ground-glow-b: "rgba(255, 200, 100, 0.5)"
  ground-glow-c: "rgba(255, 150, 50, 0.5)"
  ground-peak: "#b8722e"
  pane-tint-min: "rgba(28, 10, 2, 0.42)"
  pane-tint-max: "rgba(28, 10, 2, 0.5)"
  pane-fallback: "#3b1606"
  pane-border: "rgba(255, 237, 213, 0.22)"
  pane-lip: "rgba(255, 237, 213, 0.18)"
  pane-shadow: "rgba(28, 10, 2, 0.45)"
  well: "rgba(28, 10, 2, 0.55)"
  track: "rgba(255, 237, 213, 0.24)"
  control-border: "rgba(255, 237, 213, 0.6)"
  control-fill: "rgba(255, 237, 213, 0.1)"
  scrim: "rgba(28, 10, 2, 0.72)"
  text: "#fff7ed"
  text-muted: "#fed7aa"
  accent: "#ffc857"
  accent-deep: "#f59e0b"
  accent-ink: "#241300"
  danger: "#ffb4a2"
  danger-fill: "#fecaca"
  danger-ink: "#450a0a"
typography:
  display:
    fontFamily: "Sora, system-ui, sans-serif"
    fontSize: "clamp(2.2rem, 5.5vw, 3.5rem)"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Sora, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 3.4vw, 2rem)"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  label:
    fontFamily: "Sora, system-ui, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.05em"
    textTransform: "uppercase"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  scale:
    step-072: "0.72rem"
    step-080: "0.8rem"
    step-085: "0.85rem"
    step-090: "0.9rem"
    step-095: "0.95rem"
    step-100: "1rem"
    step-110: "1.1rem"
    step-120: "1.2rem"
    step-150: "1.5rem"
    step-200: "2rem"
    step-350: "3.5rem"
rounded:
  card: "12px"
  panel: "10px"
  input: "8px"
  control: "6px"
  pill: "999px"
spacing:
  xs: "0.4rem"
  sm: "0.7rem"
  md: "1rem"
  lg: "1.3rem"
  xl: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.control}"
    padding: "0.7rem 1.3rem"
    typography: "{typography.label}"
  button-secondary:
    backgroundColor: "{colors.well}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "0.7rem 1.3rem"
  button-vote:
    backgroundColor: "{colors.well}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    size: "2.5rem"
  badge:
    backgroundColor: "{colors.control-fill}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "0.24rem 0.6rem"
  card-pane:
    backgroundColor: "{colors.pane-tint-min}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: "0.8rem"
---

# Design System: The Shortlist

## Overview

**Creative North Star: "Glass Over Orange Dusk"**

A movie-night shortlist rendered as liquid-glass panes floating over an orange sky that darkens toward dusk. The page ground is a vertical gradient from saturated orange at the top to dark orange at the bottom, with soft orange glows that the panes visibly blur. Every piece of content (navbar, hero panels, control panels, movie cards, modals, toasts, details sections) sits on a dark-orange glass pane with a light specular lip, so the ground carries the mood and the panes carry the text. The winner's pane takes the accent when it is deliberately revealed.

Density is calm and modern: large panes, even radii, hairline borders, soft neutral depth. Motion is a quiet rise: panes settle into place, readiness changes quietly, toasts slide in from the corner. Legibility is the discipline: every pane that holds text keeps at least 4.5:1 contrast over the brightest part of the gradient, posters sit in clear (unblurred) wells, and a browser without backdrop filters gets an opaque pane with the same borders and radii.

**Key Characteristics:**
- Orange vertical gradient ground: `ground-top` at the top, `ground-mid` in the middle, `ground-bottom` at the bottom. It never carries text directly.
- Liquid-glass panes: a translucent dark-orange tint, a 20px blur with raised saturation and a brightness of 0.7, a light diagonal sheen, a 1px light border on all four sides, a specular lip, and a neutral shadow.
- One accent: gold (`accent`) with its dark ink. Everything else is cream text and dark-orange glass.
- Symmetric by construction: equal borders on every side, one squircle-inspired radius progression per component kind on every corner, equal-width horizontal cards with equal gaps and a three-zone bottom rail.
- Status lives up top: the navbar carries the board count, direct budget controls, the remaining-votes state, and the reveal.
- Sora for display over Archivo body, both self-hosted.

## Colors

Cream and gold on dark-orange glass over an orange-to-ember gradient.

### Ground
- **Ground Top** (#f97316), **Ground Mid** (#c2410c), **Ground Bottom** (#451a03): the vertical gradient, drawn on a fixed layer (`body::before`).
- **Ground Glow A, B, C** (rgba(255, 176, 72, 0.6), rgba(255, 200, 100, 0.5), rgba(255, 150, 50, 0.5)): soft orange highlights layered over the gradient as large radial ellipses on the same fixed layer. They give a pane's blur and saturation something to act on. They stay in the orange hue range and away from the left gutter.
- **Ground Peak** (#b8722e): not painted anywhere. It is the brightest backdrop a pane can sit over after blur, saturation and the brightness reduction, and the worst case for contrast tests.

### Panes
- **Pane Tint** (`pane-tint-min` rgba(28, 10, 2, 0.42) at the top, `pane-tint-max` rgba(28, 10, 2, 0.5) at the bottom): the glass fill. It is translucent (at most 0.5 alpha) so the blurred ground shows through; the backdrop filter dims what is behind it (`pane-brightness` 0.7) so contrast does not depend on an opaque tint.
- **Pane Sheen** (`pane-sheen`, a 135deg cream wash at 0.12 alpha fading out by 40%): a second background layer of the pane, never a second backdrop filter.
- **Pane Border** (rgba(255, 237, 213, 0.22)), **Pane Lip** (rgba(255, 237, 213, 0.18)), **Pane Shadow** (rgba(28, 10, 2, 0.45)).
- **Pane Fallback** (#3b1606): the opaque fill used without backdrop-filter support and under `prefers-reduced-transparency`.
- **Well** (rgba(28, 10, 2, 0.55)), **Track**, **Control Border**, **Control Fill**: sub-surfaces inside a pane. They are never glass themselves.

### Ink
- **Text** (#fff7ed) and **Text Muted** (#fed7aa): at least 4.5:1 over the pane tint on top of the brightest backdrop.
- **Accent** (#ffc857) on **Accent Ink** (#241300): the one accent, for live decisions, with its dark ink on filled controls.
- **Danger** (#ffb4a2) for error borders; **Danger Fill** (#fecaca) on **Danger Ink** (#450a0a) for the destructive confirm button.

### Named Rules
**The One Light Rule.** Gold appears only where a decision is live: an active vote, the winner, focus, the CTA, the reveal, readiness, and the selected card's merged slot badge. No other gold selection marker is painted on a card.
**The No-Halo Rule.** No chromatic `text-shadow` or blurred colored `box-shadow`. Elevation is a neutral dark shadow; focus is a solid, unblurred outline.
**The Frosted-Enough Rule.** Every pane holding text keeps at least 4.5:1 contrast over the brightest backdrop; `tests/unit/tokens-contrast.test.ts` and the accessibility suite prove it.
**The No-Text-On-Ground Rule.** Text is never placed directly on the gradient; it always sits on a pane.

## Typography

**Display Font:** Sora, self-hosted through `@fontsource/sora`.
**Body Font:** Archivo, self-hosted through `@fontsource/archivo`.

### Hierarchy
- **Display** (Sora, 800, clamp(2.2rem to 3.5rem), 1.04, -0.02em): the hero title.
- **Title** (Sora, 800, clamp(1.5rem to 2rem), 1.2, -0.01em): board title, details title, and card titles.
- **Label** (Sora, 600 to 700, 0.8rem, +0.05em caps): kickers, buttons, badges, chips, the status pill.
- **Body** (Archivo, 400, 1rem, 1.55): lede, notes, source copy, toast copy.

### Named Rules
**The Two-Face Rule.** Sora announces, Archivo explains. Never swap their jobs, and never add a third face.

## Layout

Layout mode follows orientation rather than width breakpoints. Portrait viewports use a vertical feed with one centered card and mandatory scroll snapping; the column is at most 520px wide. The centered card is selected, and its full `2 / 3` poster and metadata fit between compact top and bottom bars. Landscape viewports taller than 500px retain the height-derived horizontal carousel: three to five cards, a 780px card cap, and a 2400px shared-shell cap. Landscape viewports at most 500px tall show the geometric upright-device instruction instead of board actions. Opening Details removes one landscape slot without changing card geometry; in portrait, the same panel flips onto the selected card's back.

### Approved Board Composition

- **Sticky status bar:** on PC and TV, the one top status surface combines the brand, count, direct budget controls, readiness slot, missing-vote state, and reveal action. In portrait, it places Clear all at the left, Voters in the middle, and readiness or Show winner at the right.
- **Readiness slider:** it changes continuously as the vote budget becomes ready, without decorative glyphs or separate status art.
- **Larger text-first controls:** actions use clear English labels and fixed-size hit area for TV and touch input. Every portrait bar control is at least 48px.
- **Close control:** panels, dialogs, and destructive confirmations place a consistent top-right Close control. Up from the first navigation level SHALL reach Close; Down or Left from Close SHALL return to that level. Enter or Back on Close SHALL close the surface and restore focus to its origin.
- **Bounded panel scroll:** the full Details surface keeps its own bounded scroll area. PC and TV use separate right-side columns; portrait uses the same single panel as the centered card's back.
- **Footerless shell:** no visible footer is rendered. Source, author, and copyright attribution remain in head metadata (`<head>` or structured data).
- **Source action:** the board provides one clear Source action that opens source credits and external transport details without adding a footer pane.
- **English copy:** application-authored labels, states, errors, and recovery actions are short, plain, and familiar.
- **No-emoji:** the interface uses text and geometry only; application-authored UI copy SHALL NOT use emoji or pictographic symbols.

## Elevation & Depth

Panes float on a neutral shadow (`0 18px 40px` at `pane-shadow`) with an inset specular lip. The gradient lives on a dedicated fixed layer, never `background-attachment: fixed`, which smears behind `backdrop-filter`.

### Named Rules
**The Glass-Lip Rule.** Every pane has the inset top highlight; without it, it is a sticker, not glass.
**The One-Layer Rule.** Panes are never nested inside panes. Anything inside a pane uses a well or a control fill.

## Shapes

The shared squircle-inspired shape SHALL progressively enhance native `corner-shape: squircle` support and SHALL use a symmetric border-radius fallback in unsupported browsers, including Smart TV browsers. Every component family uses the one documented radius progression: cards and modals 12px (`card`), panels and the navbar 10px (`panel`), inputs, wells, and toasts 8px (`input`), chips, badges, and buttons 6px (`control`). Borders are 1px on all four sides. Native enhancement SHALL not change hit testing, content flow, or focus geometry. The status-pill dot and counter ring remain round by geometry.

## Components

### Buttons
- **Primary** (CTA, reveal, add link): `accent` fill, `accent-ink` Sora caps, 6px radius. Hover raises 2px.
- **Secondary** (import, cancel, back): `well` fill with a `control-border`, cream label.
- **Destructive confirm:** `danger-fill` with `danger-ink`.
- **Vote (+/-):** 64x56px on desktop and TV and 48x48px in portrait bars, `well` fill, a `control-border`, and cream text. Disabled controls drop to 50% opacity.
- **Clear all and Remove:** destructive interactive controls use `danger-fill` and `danger-ink`; they are never restyled as neutral wells.
- **Focus:** one complete 3px solid accent gold indicator with a dark contrasting 2px separator and a reserved component gutter. The top, right, bottom, and left edges remain visible inside scroll, overflow, modal, dialog, and side-panel containers. Focused elements SHALL be revealed by the owning scroll container before navigation continues and SHALL remain unobscured by fixed surfaces. Scroll padding SHALL prevent clipping rather than shrinking or offsetting the global indicator. Engines that do not support `:focus-visible` SHALL use a detected floor fallback with declarations identical to the modern focus rule.

Flex `gap` and `aspect-ratio` SHALL have floor-only equivalents in engines that do not support them. These equivalents SHALL preserve the documented spacing and poster or media ratios without changing modern rendering. `scrollbar-width`, `corner-shape`, and `backdrop-filter` are enhancement-only; their absence MAY change only refinement, and the existing scrollbar, border-radius, and opaque-pane fallbacks SHALL preserve usable interaction and contrast.

### Chips and badges
Year, score, IMDb, TMDB, duration, genre, and count chips are informational 6px text-first rects on `control-fill` with a `control-border`, cream text, no pointer cursor, and no focusability. Link chips and provider/source/trailer actions remain interactive and use `well`, not `control-fill`.

### Affordance Recipe
Every element that triggers an action, navigates, opens a link, or changes state SHALL use the dark interactive `well` recipe with `control-border`, cream text, a pointer cursor, and a complete gold focus ring. Primary actions and active states SHALL keep the gold accent. Every element that only presents information SHALL use `control-fill` with `control-border`, cream text, no pointer cursor, and no focusability. Disabled interactive controls SHALL stay dark and dimmed. The passive readiness state SHALL use the informational light recipe; the complete readiness state SHALL use gold.

### Cards
Glass panes with a 12px radius and 0.8rem padding. Every card shows the full `2 / 3` poster; no mobile crop is used. The title reserves exactly two lines and clamps longer text with an ellipsis. The score followed by the year sits in a fixed bottom-right row; missing values read `No score` and `No year` in the same light informational recipe. Every card carries its one-based slot at the top-left: unselected slots use the light informational recipe, while the selected slot uses one gold badge reading `<n> SELECTED` and no separate gold selection marker. Visual slot and metadata badges are hidden from assistive technology; the card name states the slot, board size, full title, year, and score, while `aria-selected` carries selection. Repeated vote counters, IMDb/TMDB links, Details links, and remove controls do not live on card fronts. In portrait, the centered card flips to the existing Details surface and the next or previous card peeks above or below it.

### Board Shell and Command Rail
On PC and TV, the shell has a sticky top status pane and an anchored bottom three-zone rail. Both use the slot-derived shell width, symmetric gutters, and centered `1fr / 2fr / 1fr` tracks, with no horizontal overflow. The left rail zone owns Add; the center owns Details, decrement, count, and increment; the right zone owns red Clear all. In portrait, Clear all moves to the fixed top bar and the bottom bar owns Add movies, Details, and the vote stepper. All existing controls retain one DOM identity. Remove is absent from both bars and appears only as the separated red `Remove from board` action at the end of the card back. Clear all SHALL open the Erase everything confirmation with initial focus on Cancel, and confirming SHALL erase the board and focus Add movies.

### Footerless Metadata and Source Action
The board SHALL render no `footer` element and SHALL NOT retain a compact attribution rail. Source, author, and copyright attribution SHALL be represented in `<head>` metadata or structured data. A geometric Source action SHALL open source credits and external transport details, return focus on Escape or Close, and never add a second visible content pane.

### Add Dialog and Title Search
The Add dialog uses two visually distinct levels: the main level offers exactly `Search by title` and `Advanced imports`, while Advanced imports offers `Paste an IMDb or TMDB link`, `Import from GitHub username`, and `Import from a Gist URL or ID`. Only one level is visible at a time. Dialogs target 40rem on PC, at most 45rem on ultrawide, and near-viewport width in portrait. The fixed header keeps Close visible while only the body scrolls. Choices remain a no-wrap vertical list in portrait.

Up from the first navigational control of the Add screen SHALL focus Close, while text inputs retain ownership of their editing arrow keys. Down or Left from Close SHALL return to that first control; Enter or Back on Close SHALL close the dialog. Back moves up one level and restores focus to the choice that opened the next screen. Escape and Close cancel pending work, close the dialog, and restore focus to `#add-movies`. Search opens a 60-character query screen with the gold Search action, live status copy, and a bounded full-row result list. The result rows reuse the dark interactive well, control-border, cream text, and muted cream meta text; they never introduce a second surface type or new color. Loading, empty, failure, duplicate, full-board, and resolving states remain in the dialog and leave the board unchanged until explicit selection.

The Add dialog SHALL keep headings and choice labels on transparent surfaces. They SHALL NOT use `pane-fallback` or another opaque pane fill; only the outer modal pane MAY use the approved opaque fallback when backdrop filters are unavailable. The LG WebOS remote SHALL follow the same flow as standardized keys: numeric arrows 37/38/39/40, Enter 13, and Back 461 SHALL use one deterministic normalization boundary while text fields retain editing ownership.

Automated evidence covers text-input arrow ownership, Up/Down result navigation, Enter activation, Back/Escape behavior, live result-count status, stale-search and Gist cancellation, bounded scroll, and Add-trigger focus return. Down from the final result focuses the visible Back action, and Up from Back focuses the final result; Up from the first result stays within the result list. Playwright state coverage includes loading, results, no results, failure, duplicate, keyless builds, desktop, ultrawide, portrait feed, and short-landscape notice, with axe-core and contrast checks kept at zero violations.

### Decorative Ground Pattern
The ground includes one original, local octagon-inspired lattice built in `GroundPattern.astro`. It uses thick 18-unit stepped strokes at 4%-8% of the cream color, is static and non-interactive, and is removed under reduced transparency. The motif is not derived from a sampled Wayuu artifact or external asset; it is an original adaptation of stepped octagonal geometry for this product.

### The Status Pill
One fixed-size native `#show-winner` button owns the fixed readiness slot. It is disabled and shows passive `X votes left` text while votes remain, then keeps the same identity and geometry while enabled with the gold `Show winner` action at full allocation. A separate visually hidden live status announces state changes. The control has no switch or range semantics and no application-authored decorative glyph.

### Winner Results
The result dialog uses the same liquid-glass modal shell, existing `panel` and `control` radii, cream text, dark well, gold accent, type scale, and four-side focus recipe. A fixed header keeps the one top-right Close control visible. Below it, one focusable result body is the single scroll container and presents the same DOM in two responsive arrangements: PC and TV show the winning feature and ranked summary side by side; portrait and narrow views stack the feature before the complete ranking. The feature SHALL keep the full `2 / 3` poster, title, year, vote count, and winning share visible without cropping; result rows SHALL preserve the complete tally order and remain informational without extra tab stops.

Opening focuses Close. Tab enters the labeled result body, Up and Down read through that body, Enter activates Close, and Escape, Back, Close, or the backdrop cancels the dialog and returns focus to `#show-winner`. Winner-only emphasis SHALL use a gold border and type accent, not emoji, confetti, radial celebration artwork, or a new motion family. The short reveal uses opacity only with the existing ease token; `prefers-reduced-motion: reduce` renders the final state without animation or transform.

### The Counter
A 3.2rem ring: `track` for the track, `accent` for the arc, whose sweep equals the movie's share of the top allocation.

### Toasts
Glass panes bottom-right over an `aria-live` region, 8px radius, at most three visible, auto-dismiss after 4 seconds. Errors take a `danger` border.

### Details sections
One board-owned side panel with Watch and About views. Watch owns country, availability state, and attribution. About owns the full title, overview, available facts, and trailer; the shared source action remains outside the scrolling body.

### Details Side Panel
On PC and TV, the contextual board Details surface occupies exactly one card slot in the dedicated right-side workspace, never covering or nesting over cards. Selector-independent layout state SHALL render the carousel and panel as separate non-overlapping right-side columns. It uses the existing `panel` radius, dark glass fill, symmetric 1px border, and stretches exactly to the rendered card row. Its width equals the current card width and the gap after the last card equals the carousel gap. Opening or closing Details changes only the visible count, not card size or rail position. The fixed header places equal Watch and About tabs and the top-right geometric `x` Close control on one row. The title sits below in exactly two reserved lines and ends longer titles with an ellipsis; a visually hidden full-title node names the panel, and About repeats the full title as its first line. Only the active tab body scrolls internally with overscroll containment. Watch uses a full-row country control, two separated text-only provider categories, and one light informational attribution plate. Provider logos are forbidden.

### Portrait Card Back
In portrait, the same `#details-panel` element is positioned over the selected card's complete rectangle and flips around the vertical axis. The front card becomes inert while the back is open. A tap on a peeking card only centers and selects it. Close, Back, Escape at the tab level, or scrolling another card to the center restores the front and focus to the card. The back keeps the fixed Details header, bounded page reading, country popover, source action, and Close routes. It ends with a separated red `Remove from board` action. Flipping and unflipping use a 0.28-second rotation; `prefers-reduced-motion: reduce` uses a cross-fade with no rotation.

### Details focus navigation
Details uses three explicit focus levels: tab, active body, and active-body control. Tab movement is linear: Left on Watch stays, Right on Watch selects About, Left on About selects Watch, and Right on About reaches Close. Up from either tab also reaches Close; Down or Left from Close returns to the active tab. Enter or Back on Close closes Details and returns to the latest selected card. Down from a tab enters the active body without jumping over content. In either body, Down focuses the next control in DOM order only when that complete control is already inside the body viewport; otherwise it advances the body by about 75% of its visible height. Up applies the same rule in reverse and returns to the active tab at the top. At the lower boundary, Down reaches the shared source action after the Watch attribution or About content has been shown. Left or Right from a body or control, and Back or Escape from one of those levels, return to the active tab. An open country popover owns the first Back or Escape and returns to the country control. Back or Escape at the tab level closes Details and returns to the latest selected card. These transitions consume their event and never move the board behind the panel.

On a portrait card front, Up and Down snap to the previous or next card. Enter flips the centered card. At the first-card boundary Up enters the top bar; at the last-card boundary Down enters the bottom bar. The centered scroll position owns selection, so manual scrolling and D-pad navigation use the same selected-card state.

### Country and Provider Chips
The country control uses a dark opaque well across the full row. Opening it SHALL fill the Watch body below the fixed Details header with a `Choose country` heading and a custom listbox; a native select SHALL NOT be used. Every normalized TMDB-supported region SHALL be rendered once, up to the 250-entry DOM limit, while the list's visible height stays bounded by the Watch body and uses native vertical scrolling. The selected country is centered on open, and the active option SHALL remain fully visible with its complete four-side focus indicator during movement. There is no separate visible label on the closed control: the grid clips only the English name with an ellipsis, while the uppercase ISO code and decorative chevron always remain visible. Its accessible name is `Country: <name> (<ISO>)`. One persistent selector controller serves pointer, touch, keyboard, and D-pad activation. Up and Down move with end wrapping, Enter applies, Escape or Back cancels, letter search moves by prefix, and Left and Right are consumed without changing focus, selection, popover, or Details state. Provider work uses a title-level normalized snapshot and a stale-response guard before country derivation. Streaming and Rent always render as separate categories during loading or success, each with `Loading…` or `None listed in this country.` as needed, divided by one separator. A request failure replaces both categories with one visible sentence and Retry. The polite live status is visually hidden and announces loading, success, error, and keyless states. Provider chips use 6px radii, cream text, control borders, and 2.5rem minimum height, wrapping long names without hiding their full accessible label. Keyed Watch builds end with one light informational plate reading "Data from TMDB and JustWatch. This product uses the TMDB API but is not endorsed or certified by TMDB." The two official one-line local marks are decorative, do not focus, and are the only allowed brand marks. Keyless builds remove the plate, and About never contains it.

## State, Controllers, and Interaction Contracts

- Stateful UI behavior SHALL use strict TypeScript classes with constructor-injected document/window, storage, limit, and asynchronous dependencies. Pure deterministic parsing and tally logic SHOULD remain functional.
- The reusable foundations SHALL include bounded response reading, cancellation scopes, storage normalization, and dialog lifecycle/focus control. Public input SHALL be guarded before splitting, regular-expression processing, JSON/text decoding, network scheduling, or DOM creation.
- The central resource-limit policy SHALL bound board and vote collections, direct input, Gist text and summaries, search and rendered results, metadata responses, concurrency, retry, timeout, and stale cancellation. Numeric limits SHALL not be duplicated across controllers.
- The strict-TypeScript request coordinator SHALL be the only owner of the global network concurrency window. Metadata, search, Details, regions, providers, and imports SHALL submit to it with interactive or background priority and a stale invalidation token.
- D-pad-safe component geometry SHALL use symmetric borders and radii, equal-width rows and gaps, fixed-size controls, and enough wrapping room for long names. Every TV focus surface SHALL keep visible focus, predictable arrow/Enter behavior, Escape/Back cancellation, and focus return after closure.
- On first load, after the board state is known, spatial focus SHALL target the selected or first card on a populated board, or Add movies on an empty board, without pointer input or a prerequisite Tab activation. If focus falls to the document body, the next arrow or Enter SHALL only restore focus, without activating anything, using this priority: Clear all Cancel, Winner Close, the visible Add screen's first control, the active Details tab, the selected card, then Add movies.
- The security boundary SHALL reject or truncate untrusted input, allow only fixed metadata and CORS hosts, omit credentials from fallback requests, avoid secrets in browser source, and prevent partial bodies or stale results from reaching storage or rendering.

## Do's and Don'ts

### Do:
- **Do** keep every text surface on a pane and every pane at 4.5:1 or better.
- **Do** keep borders and radii symmetric, and one radius per component kind.
- **Do** provide the opaque fallback for browsers without backdrop filters and for reduced transparency.
- **Do** ease with `cubic-bezier(0.22, 1, 0.36, 1)` and remove animation under reduced motion.

### Don't:
- **Don't** nest panes, and don't blur posters.
- **Don't** add a second accent hue or a third typeface.
- **Don't** put text directly on the gradient.
- **Don't** add glows or colored shadows.
