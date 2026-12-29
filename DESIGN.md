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
    backgroundColor: "{colors.control-fill}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "0.7rem 1.3rem"
  button-vote:
    backgroundColor: "{colors.control-fill}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    size: "2.5rem"
  badge:
    backgroundColor: "{colors.well}"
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
**The One Light Rule.** Gold appears only where a decision is live: an active vote, the winner, focus, the CTA, the reveal, and readiness.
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

One 1120px shared shell width with 1.5rem outer gutters. The top sticky status bar and bottom command rail use the same width, gutters, and centered `1fr / 2fr / 1fr` track geometry. Rail regions never wrap or add a second row. The board uses one sticky status bar for the brand, count, direct budget controls, readiness, and reveal action; it does not add a separate navbar-led status system or a budget modal. The automatically changing readiness slot communicates the allocated vote share and all missing or ready states. The board is a full-width landscape shell with a horizontal three-card carousel by default and larger text-first controls in an equal three-zone sticky command rail. At Mobile landscape, labels collapse before region structure does while accessible names and tooltips remain. The carousel adapts up to five cards on ultrawide screens and keeps at least two beside Details. Unsupported portrait viewports show a rotate-to-landscape state. Add, winner, and other dialogs use a vertical list or horizontal action row.

### Approved Board Composition

- **Sticky status bar:** the one top status surface combines the brand, count, direct budget controls, readiness slot, missing-vote state, and reveal action.
- **Readiness slider:** it changes continuously as the vote budget becomes ready, without decorative glyphs or separate status art.
- **Larger text-first controls:** actions use clear English labels and enough fixed-size hit area for TV and touch input; Mobile landscape hides only visible labels.
- **Close control:** panels, dialogs, and destructive confirmations place a consistent top-right Close control that returns focus and supports Escape/Back.
- **Bounded panel scroll:** the full Details side panel keeps its own bounded scroll area and never covers or nests over cards.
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
- **Secondary** (import, cancel, clear all, back): `control-fill` with a `control-border`, cream label.
- **Destructive confirm:** `danger-fill` with `danger-ink`.
- **Vote (+/-):** 64x56px on desktop and TV, 48x48px on Mobile landscape, with a `control-border`. Disabled controls drop to 50% opacity.
- **Focus:** one complete 3px solid accent gold indicator with a dark contrasting 2px separator and a reserved component gutter. The top, right, bottom, and left edges remain visible inside scroll, overflow, modal, dialog, and side-panel containers. Scroll padding SHALL prevent clipping rather than shrinking or offsetting the global indicator. Engines that do not support `:focus-visible` SHALL use a detected floor fallback with declarations identical to the modern focus rule.

Flex `gap` and `aspect-ratio` SHALL have floor-only equivalents in engines that do not support them. These equivalents SHALL preserve the documented spacing and poster or media ratios without changing modern rendering. `scrollbar-width`, `corner-shape`, and `backdrop-filter` are enhancement-only; their absence MAY change only refinement, and the existing scrollbar, border-radius, and opaque-pane fallbacks SHALL preserve usable interaction and contrast.

### Chips and badges
Year, score, IMDb, TMDB, and Details badges are 6px text-first rects on a `well` with a `control-border`. Links open external pages in a new tab with `rel="noopener noreferrer"`; Details opens in the board panel.

### Cards
Glass panes with a 12px radius and 0.8rem padding. Cards are poster-first and show only poster, title, year, score, and a non-color selected state. PC and TV posters use `2 / 3`; Mobile landscape uses a `16 / 7` crop. Repeated vote counters, IMDb/TMDB links, Details links, and remove controls do not live on cards; the selected-card command rail owns those actions.

### Board Shell and Command Rail
The shell has a sticky top status pane and a sticky bottom three-zone rail. Both use the same centered `1fr / 2fr / 1fr` tracks and no horizontal overflow. The left zone owns Add; the center owns Details, decrement, count, increment, and Remove for the selected movie; the right zone owns red Clear all. Wide actions show geometric icons and English labels. Mobile landscape shows the same accessible names and native tooltips with only the visible label hidden. Remove and Clear all are immediate destructive actions.

### Footerless Metadata and Source Action
The board SHALL render no `footer` element and SHALL NOT retain a compact attribution rail. Source, author, and copyright attribution SHALL be represented in `<head>` metadata or structured data. A geometric Source action SHALL open source credits and external transport details, return focus on Escape or Close, and never add a second visible content pane.

### Add Dialog and Title Search
The Add dialog uses two visually distinct levels: the main level offers exactly `Search by title` and `Advanced imports`, while Advanced imports offers `Paste an IMDb or TMDB link`, `Import from GitHub username`, and `Import from a Gist URL or ID`. Only one level is visible at a time. Dialogs target 40rem on PC, at most 45rem on ultrawide, and near-viewport width on Mobile landscape. The fixed header keeps Close visible while only the body scrolls. PC and TV choices use a centered vertical stack; Mobile landscape uses compact columns for the main and Advanced choices without wrapping labels.

Back moves up one level and restores focus to the choice that opened the next screen. Escape and Close cancel pending work, close the dialog, and restore focus to `#add-movies`. Search opens a 60-character query screen with the gold Search action, live status copy, and a bounded full-row result list. The result rows reuse control-fill, control-border, cream text, and muted cream meta text; they never introduce a second surface type or new color. Loading, empty, failure, duplicate, full-board, and resolving states remain in the dialog and leave the board unchanged until explicit selection.

The Add dialog SHALL keep headings and choice labels on transparent surfaces. They SHALL NOT use `pane-fallback` or another opaque pane fill; only the outer modal pane MAY use the approved opaque fallback when backdrop filters are unavailable. The LG WebOS remote SHALL follow the same flow as standardized keys: numeric arrows 37/38/39/40, Enter 13, and Back 461 SHALL use one deterministic normalization boundary while text fields retain editing ownership.

Automated evidence covers text-input arrow ownership, Up/Down result navigation, Enter activation, Back/Escape behavior, live result-count status, stale-search and Gist cancellation, bounded scroll, and Add-trigger focus return. Down from the final result focuses the visible Back action, and Up from Back focuses the final result; Up from the first result stays within the result list. Playwright state coverage includes loading, results, no results, failure, duplicate, keyless builds, desktop, ultrawide, and Mobile landscape, with axe-core and contrast checks kept at zero violations.

### Decorative Ground Pattern
The ground includes one original, local octagon-inspired lattice built in `GroundPattern.astro`. It uses thick 18-unit stepped strokes at 4%-8% of the cream color, is static and non-interactive, and is removed under reduced transparency. The motif is not derived from a sampled Wayuu artifact or external asset; it is an original adaptation of stepped octagonal geometry for this product.

### The Status Pill
One fixed-size native `#show-winner` button owns the fixed readiness slot. It is disabled and shows passive `X votes left` text while votes remain, then keeps the same identity and geometry while enabled with the gold `Show winner` action at full allocation. A separate visually hidden live status announces state changes. The control has no switch or range semantics and no application-authored decorative glyph.

### The Counter
A 3.2rem ring: `track` for the track, `accent` for the arc, whose sweep equals the movie's share of the top allocation.

### Toasts
Glass panes bottom-right over an `aria-live` region, 8px radius, at most three visible, auto-dismiss after 4 seconds. Errors take a `danger` border.

### Details sections
Two glass panes (TMDB and IMDb) with a backdrop, poster, facts, overview, cast, and links.

### Details Side Panel
The contextual board Details surface occupies a dedicated right-side pane, never covering or nesting over cards. Selector-independent layout state SHALL render the carousel and panel as separate non-overlapping right-side columns without relying on relational selectors. It uses the existing `panel` radius, dark glass fill, symmetric 1px border, and stretches to the rendered card row, with a default width of approximately 34% of the supported board workspace. The outer box keeps the head, top-right geometric `x` Close control, identity, and exactly two equal Watch/About tabs fixed. About owns overview, facts, cast, IMDb, TMDB, and source links. Only the active tab body scrolls internally with overscroll containment. Watch uses one country control and two text-only provider categories, with provider names in control-fill chips and no nested glass or logos.

### Details focus navigation
Details uses three explicit focus levels: tab, active body, and active-body control. Down from a tab enters the active body; Down from Watch or About enters its first visible enabled control. Up at the top of the active body, or Left/Right from the body, returns to the active tab. About keeps Up/Down as internal static scrolling. Watch and About traverse visible controls with Up/Down, keep the active control visible, and leave to the active tab with Left/Right or Back/Escape. An open country popover owns the first Back or Escape and returns to the country control. The next Back or Escape from a body or control returns to the tab; only a Back or Escape at the tab level closes Details and returns to the latest selected card. These transitions consume their event and never move the board behind the panel.

### Country and Provider Chips
The country control uses a dark opaque well and a bounded listbox with at most 10 visible rows. It displays `Name (ISO)` and keeps one persistent selector controller for pointer, touch, keyboard, and D-pad activation. Up/Down, Enter, Escape/Back, and letter search preserve a stable selected region. Provider work uses a title-level normalized snapshot and a stale-response guard before country derivation. Provider chips use 6px radii, cream text, control borders, and 2.5rem minimum height, wrapping long names without hiding their full accessible label. Loading, retry, keyless, category-empty, and country-specific error copy stays in a polite live region.

## State, Controllers, and Interaction Contracts

- Stateful UI behavior SHALL use strict TypeScript classes with constructor-injected document/window, storage, limit, and asynchronous dependencies. Pure deterministic parsing and tally logic SHOULD remain functional.
- The reusable foundations SHALL include bounded response reading, cancellation scopes, storage normalization, and dialog lifecycle/focus control. Public input SHALL be guarded before splitting, regular-expression processing, JSON/text decoding, network scheduling, or DOM creation.
- The central resource-limit policy SHALL bound board and vote collections, direct input, Gist text and summaries, search and rendered results, metadata responses, concurrency, retry, timeout, and stale cancellation. Numeric limits SHALL not be duplicated across controllers.
- The strict-TypeScript request coordinator SHALL be the only owner of the global network concurrency window. Metadata, search, Details, regions, providers, and imports SHALL submit to it with interactive or background priority and a stale invalidation token.
- D-pad-safe component geometry SHALL use symmetric borders and radii, equal-width rows and gaps, fixed-size controls, and enough wrapping room for long names. Every TV focus surface SHALL keep visible focus, predictable arrow/Enter behavior, Escape/Back cancellation, and focus return after closure.
- On first load, after the board state is known, spatial focus SHALL target the selected or first card on a populated board, or Add movies on an empty board, without pointer input or a prerequisite Tab activation.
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
