# Spec Delta

## MODIFIED Requirements

### Requirement: Layout is symmetric
The landscape board SHALL use a horizontal carousel of equal-size cards and equal gaps whose card size derives from the available row height. PC and TV viewports SHALL show three to five cards. Opening the Details panel SHALL reduce the visible count by exactly one without changing card size. The top status bar and bottom three-zone command rail SHALL keep symmetric padding, alignment, borders, and radii. Portrait viewports SHALL render the vertical card feed, and landscape viewports at most 500px tall SHALL show the turn-upright notice.

#### Scenario: Board columns are equal
- **WHEN** a landscape viewport renders a board with at least three movies
- **THEN** every visible card has the same width and height and the horizontal gaps are equal

#### Scenario: Board steps down on narrow viewports
- **WHEN** a portrait viewport renders the board
- **THEN** the vertical feed shows one full-width card column instead of compressing a landscape carousel

#### Scenario: Ultrawide carousel uses available width
- **WHEN** a 21:9 or wider viewport has enough width for more than three height-derived cards
- **THEN** the carousel shows up to five cards of the same derived size

#### Scenario: Details reflows instead of covering cards
- **WHEN** the Details side panel opens on a PC or TV viewport showing N cards
- **THEN** the carousel shows N minus one cards beside the panel without overlapping it
- **AND** each card keeps its width and height

#### Scenario: Portrait view requests landscape use
- **WHEN** the viewport is landscape and at most 500px tall
- **THEN** the page shows the turn-upright notice instead of rendering a compressed board
- **AND** a portrait viewport never shows a rotate-to-landscape message

#### Scenario: Rails remain symmetric
- **WHEN** the top and bottom command surfaces render
- **THEN** their outer padding, borders, corner radii, and zone alignment follow one shared symmetric geometry

### Requirement: Sticky rails share a centered responsive grid
On PC and TV viewports, the top sticky bar and bottom command rail SHALL use the same width, gutters, and three-region `1fr / 2fr / 1fr` geometry. Every region of both surfaces, including the brand region, SHALL center its controls and SHALL NOT wrap onto a second row. Portrait viewports SHALL use the portrait bar layout instead.

#### Scenario: Rails remain aligned at every supported width
- **WHEN** the board renders on a supported PC or TV viewport
- **THEN** the top and bottom rail edges and region separators align
- **AND** every control remains in its one-row region

#### Scenario: Narrow content does not wrap
- **WHEN** the available width no longer fits every icon and English label
- **THEN** the compact label is hidden while the accessible name remains available
- **AND** no rail region wraps to a second row

#### Scenario: Every region centers its group
- **WHEN** browser automation measures each region of the top bar and the bottom rail
- **THEN** the center of each control group equals the center of its region within one pixel
- **AND** the two surfaces report the same outer width

### Requirement: Budget is one integrated control
The voter-count surface SHALL present the visible label `VOTERS`, a decrement control, the value, and an increment control as one integrated squircle-inspired capsule without a separate progress bar or progress-fill element. The decrement and increment controls SHALL reuse the rail vote-stepper recipe and size, and the value SHALL use the informational recipe. In portrait, the visible label MAY be hidden while the accessible names remain.

#### Scenario: Budget renders at any supported viewport
- **WHEN** the board renders on desktop, TV, or a portrait viewport
- **THEN** the budget elements share one aligned capsule and no progress track is visible

#### Scenario: Voter stepper matches the rail stepper
- **WHEN** the voter stepper and the rail vote stepper are measured on the same viewport
- **THEN** their buttons share fill, border, radius, and size, and both values use the informational recipe

#### Scenario: Voter controls have plain names
- **WHEN** assistive technology reads the voter controls
- **THEN** the group is named "Set the number of voters" and the buttons are named "Fewer voters" and "More voters"

## REMOVED Requirements

### Requirement: Cards adapt their poster crop without moving essential metadata off-screen
**Reason**: Mobile landscape no longer renders a board, so the `16 / 7` crop has no viewport left to serve.
**Migration**: PC and TV keep the `2 / 3` poster through "Card size derives from the available height within bounds". Portrait cards follow "Portrait cards show the full poster".

## ADDED Requirements

### Requirement: Portrait viewports render a snapping vertical feed
Portrait viewports SHALL render the board as one vertical column of cards with mandatory scroll snapping. The card snapped to the vertical center SHALL be the selected card. Tablets SHALL render the column centered at no more than 520px wide.

#### Scenario: Scrolling selects the centered card
- **WHEN** the visitor scrolls the feed until the third card snaps to the center
- **THEN** the third card becomes selected and the rail actions apply to it

#### Scenario: Tablet column is bounded
- **WHEN** the feed renders at 820x1180
- **THEN** the card column is centered and no wider than 520px

### Requirement: Portrait cards show the full poster
Portrait cards SHALL show the complete `2 / 3` poster without cropping. Their size SHALL derive from the height available between the two portrait bars so the full card, including its badge row, is visible when centered.

#### Scenario: Minimum viewport shows a whole card
- **WHEN** the feed renders at 360x560 and 390x700
- **THEN** the centered card, its poster, title, and badges are fully visible between the bars

### Requirement: Portrait bars separate frequent and destructive actions
In portrait, the top bar SHALL hold Clear all at its left corner, the Voters stepper, and the readiness or Show winner control. The bottom bar SHALL hold Add movies, Details, and the vote stepper. Every control SHALL be at least 48px. Remove SHALL NOT appear in either bar.

#### Scenario: Bars render at the minimum width
- **WHEN** the feed renders at 360x640
- **THEN** both bars show their controls on one row without clipping, each at least 48px

### Requirement: Card flips animate and respect reduced motion
Flipping a card to its back and back to its front SHALL animate as a flip around the vertical axis. With `prefers-reduced-motion: reduce`, both transitions SHALL be a cross-fade without rotation.

#### Scenario: Reduced motion is requested
- **WHEN** reduced motion is requested and the visitor flips a card
- **THEN** the card cross-fades to its back without any rotation transform
