# Spec Delta

## ADDED Requirements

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
