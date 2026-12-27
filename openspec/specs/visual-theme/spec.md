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
The landscape board SHALL use a horizontal carousel of equal-height cards and equal gaps, showing three cards by default and up to five when the available width permits. Opening the Details panel SHALL reduce the carousel to the greatest valid count that fits, with at least two cards when both surfaces are visible. The top status bar and bottom three-zone command rail SHALL keep symmetric padding, alignment, borders, and radii; portrait viewports SHALL show a rotate-to-landscape state rather than a squeezed mobile grid.

#### Scenario: Board columns are equal
- **WHEN** a landscape viewport renders a board with at least three movies
- **THEN** three equally sized poster-first cards are visible with equal horizontal gaps

#### Scenario: Board steps down on narrow viewports
- **WHEN** the supported landscape width falls below the 3-card target and the board is not in portrait rotation mode
- **THEN** the carousel shows two equally sized cards rather than compressing them below the minimum readable width

#### Scenario: Ultrawide carousel uses available width
- **WHEN** a 21:9 or wider viewport has enough space for more than three cards
- **THEN** the carousel shows up to five cards without shrinking below the minimum readable card width

#### Scenario: Details reflows instead of covering cards
- **WHEN** the Details side panel opens on a 16:9 viewport
- **THEN** the carousel shows two equally sized cards beside the panel without overlapping it

#### Scenario: Portrait view requests landscape use
- **WHEN** the viewport is portrait and below the supported landscape threshold
- **THEN** the page shows a rotate-to-landscape message instead of rendering a compressed multi-card board

#### Scenario: Rails remain symmetric
- **WHEN** the top and bottom command surfaces render
- **THEN** their outer padding, borders, corner radii, and zone alignment follow one shared symmetric geometry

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

### Requirement: Decorative SVG pattern preserves legibility
The orange ground SHALL include one original, local SVG pattern with large octagonal geometry, thick strokes, low orange-gradient opacity, and no interactive or animated behavior. The pattern MUST remain decorative and MUST NOT lower glass text contrast below WCAG 2.2 AA.

#### Scenario: Pattern is decorative
- **WHEN** the board renders
- **THEN** the SVG pattern is hidden from assistive technology and cannot receive pointer or keyboard focus

#### Scenario: Pattern remains subtle
- **WHEN** the pattern is sampled behind the brightest content pane
- **THEN** text and non-text UI contrast still meet the accessibility thresholds

#### Scenario: Pattern respects reduced transparency
- **WHEN** the visitor prefers reduced transparency
- **THEN** the page uses the opaque pane fallback and suppresses or substantially reduces the pattern layer

#### Scenario: Pattern is local and bounded
- **WHEN** the page is built and loaded
- **THEN** the pattern is a static local asset built from one reusable SVG pattern rather than external or user-controlled markup

### Requirement: Destructive controls share button geometry
Remove and Clear all SHALL use red destructive styling while preserving the same height, radius, typography, padding family, spacing, and focus geometry as peer controls.

#### Scenario: Remove aligns with selected-card actions
- **WHEN** the selected-card rail renders
- **THEN** Remove occupies the same row and uses the same dimensions as Details and vote controls

#### Scenario: Destructive focus remains visible
- **WHEN** Remove or Clear all receives keyboard or D-pad focus
- **THEN** the red control also shows the shared non-color focus outline

#### Scenario: Clear all remains secondary
- **WHEN** Clear all renders in the board zone
- **THEN** it is visually destructive but does not inherit the primary gold CTA fill

### Requirement: Details panel preserves board geometry
The Details panel SHALL be a glass pane aligned to the right edge of the board workspace. Opening it SHALL reflow the carousel into the remaining width and SHALL not cover or nest over a card pane.

#### Scenario: Panel has a dedicated region
- **WHEN** Details is open
- **THEN** cards remain in a separate carousel region and no card is obscured by the panel

#### Scenario: Panel geometry is symmetric
- **WHEN** the panel renders
- **THEN** its four borders, radii, and outer padding follow the existing glass-pane rules

### Requirement: Provider chips use text-only hierarchy
Streaming and Rent providers SHALL use equal-height text chips or rows with provider names and no provider logos. Category headings and chips SHALL remain legible over the glass pane and SVG pattern.

#### Scenario: Provider categories align
- **WHEN** both Streaming and Rent have results
- **THEN** each category uses a stable heading and aligned chip grid

#### Scenario: Long provider name wraps safely
- **WHEN** a provider name is longer than a single chip row
- **THEN** the name wraps or truncates with an accessible full label without changing neighboring chip geometry

### Requirement: Country selector is a pane-safe control
The closed country selector and open region list SHALL use opaque wells or control fills, symmetric borders, and visible focus without nested glass panes.

#### Scenario: Country list opens
- **WHEN** the selector opens
- **THEN** its list uses a control surface nested inside the panel rather than a second backdrop-filter pane

#### Scenario: Provider contrast passes
- **WHEN** the panel is displayed over the brightest ground and SVG pattern sample
- **THEN** headings, country labels, provider chips, and focus outlines meet AA thresholds

### Requirement: Details panel has bounded internal geometry
The Details panel SHALL keep a fixed overall height aligned with the carousel and SHALL scroll only the active tab body. Tabs and the Close action SHALL stay visible, and panel content MUST NOT overflow its box.

#### Scenario: Long content renders
- **WHEN** a movie has overview and ten cast entries that exceed the available panel height
- **THEN** the body scrolls internally while tabs and Close remain fixed

#### Scenario: Provider names wrap
- **WHEN** a provider name is long
- **THEN** the provider action wraps safely inside the panel without escaping its border

### Requirement: Panel width remains TV-readable
The panel SHALL occupy approximately 34% of the supported board workspace as the default, keeping at least two cards visible beside it. It MAY expand when automated geometry checks show 34% would clip required controls.

#### Scenario: 16:9 board opens Details
- **WHEN** Details opens at the supported 16:9 viewport
- **THEN** two movie cards and the panel remain visible without horizontal document overflow

#### Scenario: Ultrawide board opens Details
- **WHEN** Details opens at an ultrawide viewport
- **THEN** the panel preserves readable line lengths while the carousel keeps the configured maximum visible-card behavior

### Requirement: User-facing UI copy is English, plain, and text-first
Application-authored user-facing copy SHALL use short English labels, familiar verbs, and direct recovery instructions. Technical identifiers and implementation terminology MUST NOT appear when a simpler action-oriented message can explain the state.

#### Scenario: A visitor reads an action
- **WHEN** the interface presents an action, status, dialog, or error
- **THEN** the text uses plain English and names the next useful action when one exists

#### Scenario: A source fails
- **WHEN** search, country, provider, or detail data cannot be loaded
- **THEN** the message explains the failure and offers retry or an alternative without exposing endpoints, IDs, tokens, or internal resolution steps

### Requirement: Application-authored UI does not use emoji
Application-authored branding, controls, score indicators, fallback artwork, dialogs, toasts, and decorative copy MUST NOT use emoji or pictographic symbols. Meaning MUST remain understandable from text and geometry alone.

#### Scenario: Authored controls render
- **WHEN** automated tests inspect the board, dialogs, panel, fallback poster, and footer
- **THEN** no application-authored emoji is present

#### Scenario: Meaning remains available
- **WHEN** an action or state has no decorative glyph
- **THEN** its text label and accessible name fully communicate its purpose

### Requirement: Reference files define the approved board composition
`DESIGN.md` and `.impeccable/design.json` SHALL define one sticky status bar, an automatically changing vote-readiness slider, a compact command rail, a text-first full Details panel, a consistent top-right Close control, and a compact non-pane footer. The machine-readable and narrative sources MUST remain synchronized.

#### Scenario: Reference composition is complete
- **WHEN** repository guards compare the narrative and machine-readable design references
- **THEN** both sources describe the same approved shell, readiness, panel, control, and footer components

#### Scenario: A later component changes
- **WHEN** an apply task changes a referenced component recipe or token
- **THEN** the paired design references are updated together and the relevant automated detectors pass

### Requirement: The board uses one sticky status bar
The board SHALL use one sticky top status bar for brand, board count, voter control, remaining-vote status, and the winner-ready action. A second glass status header or full-width glass footer MUST NOT compete with it.

#### Scenario: Board status renders
- **WHEN** the board page loads at a supported landscape viewport
- **THEN** one top sticky pane contains the board count, voter control, and readiness state

#### Scenario: The footer renders
- **WHEN** the board reaches its lower boundary
- **THEN** the disclaimer and credit appear as compact text without a large glass pane

### Requirement: TV controls use a larger text-first scale
Primary text actions SHALL use approximately 1rem to 1.1rem Sora labels and at least 3.5rem height. Secondary actions SHALL remain at least 3.25rem high, while compact `+`, `-`, and Close controls SHALL provide at least a 3.2rem square target.

#### Scenario: A text button is rendered
- **WHEN** the TV shell renders a primary or secondary action
- **THEN** the action uses the approved minimum text and hit-target scale without truncating its label

#### Scenario: A compact control is rendered
- **WHEN** a vote or Close control renders
- **THEN** its symbol or text and focus outline remain legible inside the approved square target

### Requirement: Close controls are visually consistent
Modal and panel surfaces SHALL place a text-first Close control in the same top-right region with shared size, border, radius, and focus geometry. Back controls that navigate within a multi-screen dialog SHALL remain separate from closing the surface.

#### Scenario: A surface can be closed
- **WHEN** Add, vote budget, winner, or Details is open
- **THEN** the surface exposes a consistently placed Close action

#### Scenario: Search moves to the prior screen
- **WHEN** the visitor activates Back inside title search
- **THEN** only the search screen changes and the Add dialog remains governed by its separate Close action

### Requirement: Sticky rails share a centered responsive grid
The top sticky bar and bottom command rail SHALL use the same width, gutters, and three-region `1fr / 2fr / 1fr` geometry. Every region SHALL center its controls and SHALL NOT wrap onto a second row at a supported PC, TV ultrawide, or Mobile landscape viewport.

#### Scenario: Rails remain aligned at every supported width
- **WHEN** the board renders on PC, TV ultrawide, or Mobile landscape
- **THEN** the top and bottom rail edges and region separators align
- **AND** every control remains in its one-row region

#### Scenario: Narrow content does not wrap
- **WHEN** the available width no longer fits every icon and English label
- **THEN** the compact label is hidden while the accessible name remains available
- **AND** no rail region wraps to a second row

### Requirement: Responsive actions use text or icon-only treatment
Actions at a wide viewport SHALL show a geometric icon and English label. At Mobile landscape, the visible label SHALL be omitted only when necessary, while the control SHALL retain its accessible name, tooltip, visible focus indicator, and activation behavior.

#### Scenario: Wide action has icon and label
- **WHEN** an action renders on PC or TV ultrawide
- **THEN** its icon and English label are both visible

#### Scenario: Compact action keeps its accessible identity
- **WHEN** an action renders icon-only on Mobile landscape
- **THEN** its accessible name identifies the action
- **AND** Enter and D-pad activation behave the same as the labeled action

### Requirement: Primary board actions share one yellow recipe
`Add movies` and `Show winner` SHALL use the same yellow primary treatment, while secondary and destructive actions SHALL remain visually distinct. A disabled primary action SHALL preserve its geometry and SHALL NOT accept activation.

#### Scenario: Add and winner share visual treatment
- **WHEN** `Add movies` and `Show winner` are visible and enabled
- **THEN** both use the approved yellow fill, dark ink, radius, typography, icon, and label recipe

#### Scenario: Full board disables Add movies
- **WHEN** the board contains nine cards
- **THEN** `Add movies` preserves its dimensions but is disabled
- **AND** activating it by pointer, keyboard, or D-pad does not open the Add dialog

### Requirement: Cards adapt their poster crop without moving essential metadata off-screen
PC and TV cards SHALL use a `2 / 3` poster. Mobile landscape cards SHALL use a `16 / 7` crop with `object-fit: cover` while title, year, and available score remain visible in the same card.

#### Scenario: PC and TV use a full poster
- **WHEN** a movie card renders on PC or TV ultrawide
- **THEN** its poster uses the `2 / 3` portrait ratio

#### Scenario: Mobile landscape uses a compact poster crop
- **WHEN** a movie card renders on Mobile landscape
- **THEN** its poster uses a `16 / 7` crop
- **AND** title, year, and score remain inside the card's visible viewport area

### Requirement: Details outer height matches the movie-card height
When Details is open, the panel SHALL stretch to the rendered outer height of the movie-card row. The panel head, identity, Close control, and tabs SHALL remain fixed while only the active body scrolls internally.

#### Scenario: Details matches cards on each viewport
- **WHEN** Details is open on PC, TV ultrawide, or Mobile landscape
- **THEN** the panel's outer height equals the rendered card row height within automated geometry tolerance

#### Scenario: Long content stays inside the panel
- **WHEN** active Details content exceeds the available body height
- **THEN** only the active tab body scrolls
- **AND** the panel border and fixed controls remain stationary

### Requirement: Dialogs use responsive bounded geometry
Add, budget-removal confirmation, winner, and other board dialogs SHALL use centered glass geometry, a fixed top-right Close control, and internal body scrolling. PC dialogs SHALL target 40rem, TV dialogs SHALL be at most 45rem, and Mobile landscape dialogs SHALL remain inside the viewport.

#### Scenario: PC and TV dialog stays readable
- **WHEN** a dialog opens on PC or TV ultrawide
- **THEN** its width follows the approved viewport limit and its body remains readable without page overflow

#### Scenario: Mobile landscape dialog stays within the viewport
- **WHEN** a dialog opens in Mobile landscape
- **THEN** header and Close remain visible while the body scrolls internally

### Requirement: Footer remains one quiet row below the command rail
The footer SHALL remain one non-glass row below the bottom command rail. Its left group SHALL show `Add movies. Cast votes. Reveal the winner.`, its center SHALL show discreet TMDB/IMDb source marks, and its right group SHALL show `Developed by @leandjb · © 2026 · All rights reserved.`

#### Scenario: Footer is separated into three aligned groups
- **WHEN** the footer renders on a supported landscape viewport
- **THEN** product copy is left-aligned, source marks are centered, and credit is right-aligned on one row

#### Scenario: Mobile footer stays on one row
- **WHEN** the footer renders in Mobile landscape
- **THEN** it uses compact logos and copy without wrapping or competing with the command rail

### Requirement: Add dialog presents a two-level hierarchy
The Add dialog SHALL use two visually distinct levels: a concise main level for Search and Advanced imports, and a subflow level that keeps the active route, body, and Back action readable. The interface MUST NOT show all import fields on the first level.

#### Scenario: Main level is concise
- **WHEN** Add movies opens
- **THEN** exactly two primary choices are visible
- **AND** repeated import labels and fields are hidden

#### Scenario: Subflow has one active route
- **WHEN** a Search or Advanced route opens
- **THEN** only that route's form and results are visible
- **AND** Back remains available without competing with Close

### Requirement: Add dialog copy uses short plain English
The main choices SHALL use `Search by title` and `Advanced imports`. Advanced routes SHALL use `Paste an IMDb or TMDB link`, `Import from GitHub username`, and `Import from a Gist URL or ID`.

#### Scenario: Main copy is short
- **WHEN** the first Add screen renders
- **THEN** its two choices use the approved copy

#### Scenario: Advanced copy identifies the input
- **WHEN** Advanced imports opens
- **THEN** each route identifies the accepted input source without technical or repeated helper text

### Requirement: Add dialog adapts without wrapping
PC and TV dialogs SHALL keep primary choices in a readable vertical stack, while Mobile landscape SHALL use a compact two-column or three-column action layout when height is constrained. No route labels SHALL wrap into an extra dialog row.

#### Scenario: PC and TV use a stable list
- **WHEN** Add movies opens on PC or TV ultrawide
- **THEN** its choices form a centered vertical list with large controls

#### Scenario: Mobile landscape uses compact columns
- **WHEN** Add movies opens in Mobile landscape
- **THEN** the main or Advanced choices use compact columns
- **AND** each action remains fully labeled or becomes icon-only with an accessible name

### Requirement: About uses compact semantic chips
About SHALL render Duration once and each genre as compact squircle-inspired chips beneath the DETAILS heading, followed by the STORY block. Chips SHALL wrap without truncation and SHALL use control-fill rather than nested glass panes.

#### Scenario: Long genre list wraps
- **WHEN** the title has more genres than fit on one row
- **THEN** genre chips wrap symmetrically and their full text remains visible

### Requirement: Watch provider links use wrapping chips
Streaming and Rent providers SHALL render as text-first chip-links with a shared radius, minimum hit target, long-name wrapping, and the complete focus recipe.

#### Scenario: Provider name is long
- **WHEN** a provider name exceeds one compact row
- **THEN** the chip expands or wraps without clipping its label or focus indicator

### Requirement: Details regions remain responsive and stable
The Details panel SHALL keep a fixed header, two-tab row, one scrollable active body, fixed source action, and top-right `x` Close across desktop, TV, ultrawide, and Mobile landscape.

#### Scenario: Tab or provider content changes
- **WHEN** About and Watch switch or a provider request replaces its state
- **THEN** the outer panel height and fixed regions remain stable

### Requirement: Dialog Close controls use one recipe
Modal and dialog Close controls SHALL use one squircle-inspired recipe for dimensions, padding, border, radius, top-right inset, and focus separation.

#### Scenario: Surfaces share Close geometry
- **WHEN** Add, winner, and clear-all dialogs are compared in browser geometry tests
- **THEN** their Close controls differ only by accessible name or content-specific state, not by visual recipe

### Requirement: Dialog content reserves the Close area
Modal headers SHALL reserve an exclusive top-right Close area and SHALL keep titles, Search actions, route content, and status text outside that area at every supported viewport.

#### Scenario: Search and Close remain separated
- **WHEN** the title-search screen renders in a short Mobile landscape viewport
- **THEN** Search and the Close control remain fully visible, aligned, and non-overlapping

### Requirement: Board has no visible footer surface
The board SHALL NOT render a visible footer, source strip, attribution disclosure, or second glass surface below the command rail. Attribution SHALL remain represented in document metadata.

#### Scenario: Footer is absent
- **WHEN** the built board page is rendered
- **THEN** no `footer`, Data credits control, or source-credit panel is present

### Requirement: Budget is one integrated control
The vote-budget surface SHALL present its label, decrement control, value, and increment control as one integrated squircle-inspired capsule without a separate progress bar or progress-fill element.

#### Scenario: Budget renders at any supported viewport
- **WHEN** the board renders on desktop, TV, or Mobile landscape
- **THEN** the four budget elements share one aligned capsule and no progress track is visible

### Requirement: Readiness has passive and actionable states
The readiness slot SHALL render a passive remaining-vote status while allocation is incomplete and SHALL replace it with a real `Show winner` action when complete, without slider, switch, or range semantics.

#### Scenario: Votes remain
- **WHEN** one or more votes are unallocated
- **THEN** the readiness slot shows plain status text and no winner action

#### Scenario: Allocation completes
- **WHEN** the complete vote budget is allocated
- **THEN** the fixed slot shows one `Show winner` action without shifting neighboring header zones

### Requirement: Controls use a squircle-inspired shared shape
Interactive controls and their parent component recipes SHALL use one smoother, squircle-inspired radius progression with equal geometry on every side. Browsers without native corner-shape support SHALL use the documented rounded fallback.

#### Scenario: A supported browser renders enhanced corners
- **WHEN** a supported browser renders a button, input, modal, dialog, vote-budget control, readiness control, provider chip, or Details surface
- **THEN** the shared corner recipe produces smooth rounded corners with no asymmetric edges

#### Scenario: A fallback browser renders controls
- **WHEN** a browser lacks native squircle corner support
- **THEN** it SHALL render the approved border-radius fallback without layout or focus loss

### Requirement: Focus geometry is shared by all component recipes
The design system SHALL define one focus recipe with a solid visible indicator, a contrasting separation layer, and reserved focus gutter. Scroll containers and clipping ancestors SHALL preserve all four sides of the indicator.

#### Scenario: Focus remains complete inside a clipped surface
- **WHEN** a focused control is the first, last, or edge-aligned item inside a scroll or overflow container
- **THEN** all four sides of its focus indicator remain visible

### Requirement: Board shell is footerless
The board SHALL NOT render a visible footer. Source, author, and copyright information SHALL be represented in `<head>` metadata or structured data without adding another visible content pane.

#### Scenario: Board renders without a footer
- **WHEN** the built board page is inspected
- **THEN** it contains no `footer` element and the required product attribution remains represented in document metadata

### Requirement: Interactive focus uses one inset gold line
Interactive controls and selected cards SHALL share one solid gold focus indicator that remains inside the control's rounded geometry and uses a contrasting separation layer. The indicator MUST NOT depend on an external outline offset for visibility.

#### Scenario: Focus recipe is consistent
- **WHEN** a button, input, card, tab, chip, or dialog control receives focus
- **THEN** the same gold line recipe identifies all four sides with no asymmetric gap

#### Scenario: Focus does not overlap neighbors
- **WHEN** focused controls are rendered next to one another
- **THEN** neither the focus line nor its separator extends into the neighboring hit target

### Requirement: Add-dialog text has no opaque nested plate
Modal headings and Add-choice labels SHALL sit on the parent glass pane or use a transparent treatment. They MUST NOT create an opaque second pane behind text.

#### Scenario: Add dialog text is translucent
- **WHEN** the Add dialog renders in a browser with backdrop-filter support
- **THEN** title and choice-label text has no opaque `pane-fallback` plate and remains at least WCAG 2.2 AA contrast

#### Scenario: Fallback remains opaque at the pane level
- **WHEN** backdrop filters are unavailable
- **THEN** only the modal pane uses the approved opaque fallback and nested text plates remain absent

### Requirement: Details placement has a selector-independent state
The board workspace SHALL render its two-column Details state consistently in every supported browser, including Smart-TV browsers without relational-selector support.

#### Scenario: Relational selector is unavailable
- **WHEN** Details is open in a supported browser that does not implement relational selectors
- **THEN** the workspace still renders the carousel and panel as separate non-overlapping right-side columns

### Requirement: Detail and carousel surfaces remain separate
The panel's border and shadow SHALL NOT cover a movie-card boundary, and the carousel's cards SHALL NOT paint beneath the panel.

#### Scenario: Geometry is sampled at panel boundary
- **WHEN** browser automation compares the last visible card and panel rectangles
- **THEN** the carousel gap remains non-negative and the panel does not intersect the card
