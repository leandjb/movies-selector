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

Density is calm and modern: large panes, even radii, hairline borders, soft neutral depth. Motion is a quiet rise: panes settle into place, the missing-votes pill breathes, toasts slide in from the corner. Legibility is the discipline: every pane that holds text keeps at least 4.5:1 contrast over the brightest part of the gradient, posters sit in clear (unblurred) wells, and a browser without backdrop filters gets an opaque pane with the same borders and radii.

**Key Characteristics:**
- Orange vertical gradient ground: `ground-top` at the top, `ground-mid` in the middle, `ground-bottom` at the bottom. It never carries text directly.
- Liquid-glass panes: a translucent dark-orange tint, a 20px blur with raised saturation and a brightness of 0.7, a light diagonal sheen, a 1px light border on all four sides, a specular lip, and a neutral shadow.
- One accent: gold (`accent`) with its dark ink. Everything else is cream text and dark-orange glass.
- Symmetric by construction: equal borders on every side, one radius per component kind on every corner, equal-width grid columns with equal gaps.
- Status lives up top: the navbar carries the board count, the missing-votes pill, and the reveal.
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
**The One Light Rule.** Gold appears only where a decision is live: an active vote, the winner, focus, the CTA, the reveal, and the missing-votes pill.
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
- **Body** (Archivo, 400, 1rem, 1.55): lede, notes, footer, toast copy.

### Named Rules
**The Two-Face Rule.** Sora announces, Archivo explains. Never swap their jobs, and never add a third face.

## Layout

One 1120px container with a 1.5rem gutter. The navbar is a sticky pane with brand and count chip on the left and the votes pill and reveal on the right. The hero is a grid of two equal columns (pitch panel and a stacked control column) that becomes one column under 1020px. The board is a grid of equal-width columns with equal row and column gaps that steps 3, 2, 1 at 1020px and 640px. Rows of controls are flex rows. The details page stacks a TMDB section and an IMDb section in two equal columns that collapse under 1020px.

## Elevation & Depth

Panes float on a neutral shadow (`0 18px 40px` at `pane-shadow`) with an inset specular lip. The gradient lives on a dedicated fixed layer, never `background-attachment: fixed`, which smears behind `backdrop-filter`.

### Named Rules
**The Glass-Lip Rule.** Every pane has the inset top highlight; without it, it is a sticker, not glass.
**The One-Layer Rule.** Panes are never nested inside panes. Anything inside a pane uses a well or a control fill.

## Shapes

One radius per component kind, equal on every corner: cards and modals 12px (`card`), panels and the navbar 10px (`panel`), inputs, wells, and toasts 8px (`input`), chips, badges, and buttons 6px (`control`). Borders are 1px on all four sides. The status-pill dot and the counter ring are round by geometry.

## Components

### Buttons
- **Primary** (CTA, reveal, add link): `accent` fill, `accent-ink` Sora caps, 6px radius. Hover raises 2px.
- **Secondary** (import, cancel, clear all, back): `control-fill` with a `control-border`, cream label.
- **Destructive confirm:** `danger-fill` with `danger-ink`.
- **Vote (+/-):** a 2.5rem square with a `control-border`. Disabled controls drop to 50% opacity.
- **Focus:** a solid 3px `accent` outline with a 3px offset.

### Chips and badges
Year, score (`accent` star), IMDb, TMDB, and Details badges are 6px rects on a `well` with a `control-border`. Links open external pages in a new tab with `rel="noopener noreferrer"`; Details opens in the same tab.

### Cards
Glass panes with a 12px radius and 0.8rem padding. A rank chip and a remove control sit over the poster on opaque `pane-fallback` chips (never glass, so panes do not nest). The poster lives in a clear 8px well.

### The Navbar Status Pill
A 6px chip with a dot that breathes while votes are owed; at full allocation it fills with `accent`.

### The Counter
A 3.2rem ring: `track` for the track, `accent` for the arc, whose sweep equals the movie's share of the top allocation.

### Toasts
Glass panes bottom-right over an `aria-live` region, 8px radius, at most three visible, auto-dismiss after 4 seconds. Errors take a `danger` border.

### Details sections
Two glass panes (TMDB and IMDb) with a backdrop, poster, facts, overview, cast, and links.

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
