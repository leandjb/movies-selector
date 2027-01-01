# Spec Delta

## MODIFIED Requirements

### Requirement: Layout is symmetric
The landscape board SHALL use a horizontal carousel of equal-size cards and equal gaps whose card size derives from the available row height. PC and TV viewports SHALL show three to five cards. Opening the Details panel SHALL reduce the visible count by exactly one without changing card size. The top status bar and bottom three-zone command rail SHALL keep symmetric padding, alignment, borders, and radii; portrait viewports SHALL show a rotate-to-landscape state rather than a squeezed mobile grid.

#### Scenario: Board columns are equal
- **WHEN** a landscape viewport renders a board with at least three movies
- **THEN** every visible card has the same width and height and the horizontal gaps are equal

#### Scenario: Board steps down on narrow viewports
- **WHEN** a supported Mobile landscape viewport renders the board
- **THEN** the carousel shows two equally sized cards rather than compressing them below the minimum readable width

#### Scenario: Ultrawide carousel uses available width
- **WHEN** a 21:9 or wider viewport has enough width for more than three height-derived cards
- **THEN** the carousel shows up to five cards of the same derived size

#### Scenario: Details reflows instead of covering cards
- **WHEN** the Details side panel opens on a PC or TV viewport showing N cards
- **THEN** the carousel shows N minus one cards beside the panel without overlapping it
- **AND** each card keeps its width and height

#### Scenario: Portrait view requests landscape use
- **WHEN** the viewport is portrait and below the supported landscape threshold
- **THEN** the page shows a rotate-to-landscape message instead of rendering a compressed multi-card board

#### Scenario: Rails remain symmetric
- **WHEN** the top and bottom command surfaces render
- **THEN** their outer padding, borders, corner radii, and zone alignment follow one shared symmetric geometry

### Requirement: Panel width remains TV-readable
The Details panel SHALL occupy exactly one card slot of the board workspace: its width SHALL equal the current card width, and the gap between the last visible card and the panel SHALL equal the carousel gap. At least two cards SHALL remain visible beside it on PC and TV viewports.

#### Scenario: 16:9 board opens Details
- **WHEN** Details opens at a supported 16:9 viewport
- **THEN** two or more movie cards and the panel remain visible without horizontal document overflow
- **AND** the panel width equals the card width within one pixel

#### Scenario: Ultrawide board opens Details
- **WHEN** Details opens at an ultrawide viewport
- **THEN** the panel width equals one card slot and the remaining slots show cards of unchanged size

### Requirement: Details outer height matches the movie-card height
When Details is open, the panel SHALL stretch to the rendered outer height of the movie-card row, and its content SHALL NOT contribute to the row height. The panel head, identity, Close control, and tabs SHALL remain fixed while only the active body scrolls internally.

#### Scenario: Details matches cards on each viewport
- **WHEN** Details is open on PC, TV ultrawide, or Mobile landscape
- **THEN** the panel's outer height equals the rendered card row height within automated geometry tolerance

#### Scenario: Long content stays inside the panel
- **WHEN** active Details content exceeds the available body height
- **THEN** only the active tab body scrolls
- **AND** the panel border and fixed controls remain stationary

#### Scenario: Long About overview does not grow the panel
- **WHEN** About shows an overview of thirty paragraphs on any matrix viewport
- **THEN** the panel, card, and rail rectangles equal those measured with a one-line overview
- **AND** the document does not gain vertical scroll

## ADDED Requirements

### Requirement: Card size is preserved when Details opens or closes
Opening, closing, switching tabs in, or loading content into the Details panel SHALL NOT change any card's width or height, the card row's height, or the bottom rail's position.

#### Scenario: Details opens and closes
- **WHEN** browser automation measures cards and the rail before opening Details, while it is open, and after it closes
- **THEN** card width, card height, row height, and rail top are identical within one pixel in all three states

### Requirement: Card size derives from the available height within bounds
On PC and TV viewports, the card width SHALL be the largest value for which the full card fits between the top status bar and the bottom rail. It SHALL NOT exceed 780px. The visible count SHALL be the number of such cards that fit the available width, clamped from three to five. The shell, top bar, and rail SHALL take the width of those slots, centered, and SHALL NOT exceed 2400px.

#### Scenario: Short viewport keeps titles visible
- **WHEN** the board renders at 1280x720 or 1366x768
- **THEN** every visible card title and its metadata are fully above the bottom rail

#### Scenario: Large viewport caps card width
- **WHEN** the board renders at 2560x1600 or larger
- **THEN** no card is wider than 780px and the shell is no wider than 2400px

#### Scenario: Shell matches the card slots
- **WHEN** the board renders at any matrix viewport
- **THEN** the shell, top bar, and rail widths equal the visible card slots plus their gaps and padding, centered with equal side margins

### Requirement: The rail is anchored and the card row is vertically centered
The bottom command rail SHALL keep one position relative to the viewport bottom at every viewport and state. The card row SHALL be vertically centered between the top status bar and the rail.

#### Scenario: Tall viewport leaves balanced space
- **WHEN** the board renders at 2560x1440 or 2880x1800
- **THEN** the space above the card row equals the space below it within one pixel
- **AND** the rail bottom inset equals its inset at 1920x1080

### Requirement: Posters load a resolution matched to their rendered size
TMDB-backed card posters SHALL offer `w500` and `w780` variants and SHALL declare their rendered width, so the browser selects the smallest variant that covers the rendered width times the device pixel ratio. Posters without a TMDB path SHALL keep their single source and fallback behavior.

#### Scenario: High-density display
- **WHEN** a card renders 498 CSS pixels wide at device pixel ratio 2
- **THEN** the browser loads the `w780` poster variant

#### Scenario: Standard-density display
- **WHEN** a card renders 450 CSS pixels wide at device pixel ratio 1
- **THEN** the browser loads the `w500` poster variant

### Requirement: Board geometry is proven across a viewport matrix
Automated browser tests SHALL prove the board geometry rules at 1280x720, 1366x768, 1440x900, 1512x982, 1680x1050, 1920x1080, 1920x1200, 2560x1080, 2560x1440, 2560x1600, 2880x1800, 3440x1440, and 3840x2160 in the pinned Chromium image. They SHALL also prove 1280x720 and 1920x1080 in Chromium 79.

#### Scenario: Matrix runs in Docker
- **WHEN** `docker compose run --rm browser-test` and `docker compose run --rm e2e-legacy` run
- **THEN** every matrix viewport proves card preservation, panel height, rail anchoring, centering, and absence of horizontal overflow
