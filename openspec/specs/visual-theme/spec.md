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
Every content surface (navbar, hero panels, control panels, movie cards, modals, toasts, details sections) SHALL be a liquid-glass pane: a translucent dark-orange tint over a background blur of at least 16px with increased saturation, a light specular edge highlight, and a soft neutral shadow. The tint SHALL be translucent enough for the blurred backdrop to show through (at most 0.5 alpha at its most opaque stop). Text-bearing panes MUST keep text contrast at or above WCAG 2.2 AA over the brightest backdrop a pane can sit over. Glass panes MUST NOT be nested inside glass panes.

#### Scenario: Panes are frosted
- **WHEN** a content surface is rendered in a browser that supports backdrop filters
- **THEN** its computed backdrop filter includes a blur of at least 16px

#### Scenario: Glass is not nested
- **WHEN** the page is rendered
- **THEN** no glass pane has a glass-pane ancestor

### Requirement: Every pane kind blurs what is behind it
Each pane kind SHALL apply its backdrop filter in every state, including while its entrance animation runs and after it ends. The browser suite MUST prove the blur on rendered pixels for every pane kind (navbar, hero panel, control panel, movie card, modal dialog, toast, details section): a sharp edge placed behind a pane MUST be visibly softened where it passes behind the pane and MUST stay sharp outside it.

#### Scenario: Computed backdrop filter is set on every pane kind
- **WHEN** each pane kind is rendered, including movie cards during and after their entrance animation
- **THEN** its computed backdrop filter is not `none` and includes a blur of at least 16px

#### Scenario: A sharp edge is softened behind a pane
- **WHEN** a high-contrast edge is placed behind a pane of each kind
- **THEN** the luminance step across the edge is spread over a wider distance behind the pane than in the open ground beside it

#### Scenario: Cards blur in the grid
- **WHEN** the board page holds movie cards over the ground
- **THEN** each card passes the same pixel proof as the other pane kinds

### Requirement: The ground gives the glass something to refract
The ground layer SHALL carry soft ambient light shapes (for example, large blurred radial highlights) in addition to the vertical orange gradient, so that a pane's blur and saturation visibly change what is behind it. The vertical gradient MUST keep darkening toward the bottom, and the ambient shapes MUST stay within the orange hue range. Text MUST NOT sit directly on the ground.

#### Scenario: Ground has local variation
- **WHEN** ground pixels are sampled at several points on the same horizontal line in a viewport with no pane at those points
- **THEN** their luminance is not constant across the line

#### Scenario: Gradient still darkens and stays orange
- **WHEN** the ground is sampled down the left gutter
- **THEN** luminance decreases toward the bottom and every sample has an orange hue (15° to 40°)

### Requirement: Panes carry a specular sheen
Each pane SHALL show a light diagonal sheen over its tint in addition to the edge highlight, drawn without a second backdrop filter, so panes are not nested glass. The sheen MUST NOT lower text contrast below WCAG 2.2 AA.

#### Scenario: Sheen is present on every pane kind
- **WHEN** the computed background of each pane kind is read
- **THEN** it includes a gradient layer for the sheen and the pane keeps exactly one backdrop filter

#### Scenario: Contrast holds with the sheen
- **WHEN** the accessibility suite samples text over each pane kind at both viewports
- **THEN** every measured contrast meets its AA threshold

### Requirement: Opaque fallbacks are unchanged by the glass upgrade
Browsers without backdrop filters, and users who prefer reduced transparency, SHALL still get the opaque pane fill with no backdrop filter and no sheen that lowers contrast.

#### Scenario: Reduced transparency stays opaque
- **WHEN** the page renders with `prefers-reduced-transparency: reduce`
- **THEN** every pane kind has an opaque background and no backdrop filter, and contrast meets AA

#### Scenario: No backdrop-filter support stays opaque
- **WHEN** the page renders with backdrop-filter support disabled
- **THEN** every pane kind has an opaque background and contrast meets AA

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
