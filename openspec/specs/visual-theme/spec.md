# visual-theme Specification

## Purpose

Defines the site's visual language: an orange vertical gradient ground darkening to dark orange at the bottom, liquid-glass panes with symmetric borders, and symmetric grid and flex layouts, while keeping every text surface legible.

## Requirements

### Requirement: Background is an orange vertical gradient
The page background SHALL be a top-to-bottom linear gradient whose top stop is a saturated orange and whose bottom stop is a dark orange of lower relative luminance. The gradient MUST cover the full viewport at every scroll position on every page. Text MUST NOT be placed directly on the gradient.

#### Scenario: Gradient darkens toward the bottom
- **WHEN** a page is rendered in a desktop and a mobile viewport
- **THEN** the sampled background color at the bottom of the viewport has lower relative luminance than at the top, and both samples have an orange hue (15° to 40°)

#### Scenario: Gradient covers the scrolled page
- **WHEN** the board page is scrolled to its end
- **THEN** no viewport region shows a background other than the gradient

### Requirement: Content sits on liquid-glass panes
Every content surface (navbar, hero panels, control panels, movie cards, modals, toasts, details sections) SHALL be a liquid-glass pane: a translucent dark-orange tint over a background blur of at least 16px with increased saturation, a light specular edge highlight, and a soft neutral shadow. Text-bearing panes MUST use a tint opaque enough to keep text contrast at or above WCAG 2.2 AA over the brightest gradient stop. Glass panes MUST NOT be nested inside glass panes.

#### Scenario: Panes are frosted
- **WHEN** a content surface is rendered in a browser that supports backdrop filters
- **THEN** its computed backdrop filter includes a blur of at least 16px

#### Scenario: Glass is not nested
- **WHEN** the page is rendered
- **THEN** no glass pane has a glass-pane ancestor

### Requirement: Borders are symmetric
Every glass pane SHALL have the same border width, style, and color on all four sides and the same radius on all four corners, and panes of the same component kind SHALL share one radius value.

#### Scenario: Card borders match on every side
- **WHEN** the computed styles of every movie card are inspected
- **THEN** each card's four border widths are equal, its four corner radii are equal, and all cards share the same radius

### Requirement: Layout is symmetric
The movie board SHALL be a grid of equal-width columns with equal row and column gaps that steps from three columns to two to one as the viewport narrows. The hero SHALL use two equal-width columns on wide viewports and one column on narrow ones. Rows of controls SHALL use flex layouts.

#### Scenario: Board columns are equal
- **WHEN** the board is rendered at a wide viewport with at least three movies
- **THEN** the first-row cards have equal widths and equal gaps

#### Scenario: Board steps down on narrow viewports
- **WHEN** the board is rendered at viewport widths of 1280px, 800px, and 400px
- **THEN** it shows three, two, and one columns respectively

### Requirement: Glass degrades without backdrop filters
In browsers that do not support backdrop filters, including Smart TV browsers, panes SHALL fall back to an opaque dark-orange fill with the same borders and radii, and text contrast MUST still meet WCAG 2.2 AA.

#### Scenario: Fallback fill is opaque
- **WHEN** the page is rendered with backdrop-filter support disabled
- **THEN** every pane has an opaque background color and text contrast still meets the AA threshold

### Requirement: Design documentation matches the shipped styles
`DESIGN.md` and `.impeccable/design.json` SHALL describe the shipped tokens and components, and the impeccable detector MUST report no unexplained findings for the built site.

#### Scenario: Detector passes
- **WHEN** the impeccable detector runs against the built site's HTML and CSS
- **THEN** it reports zero findings other than those registered with a documented reason in `.impeccable/config.json`
