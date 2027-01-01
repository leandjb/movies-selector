# Spec Delta

## ADDED Requirements

### Requirement: Interactive and informational elements use distinct recipes
Every element that triggers an action, navigates, opens a link, or changes state SHALL use the dark interactive recipe: `--well` fill, `--control-border`, cream text, and a pointer cursor. Every element that only presents information SHALL use the light informational recipe: `--control-fill` fill, `--control-border`, cream text, no pointer cursor, and no focusability. Primary actions and active states SHALL keep the gold accent.

#### Scenario: Interactive elements are dark
- **WHEN** the built page is inspected for `button`, `a[href]`, `[role=tab]`, and `[role=option]` elements that are not primary or active
- **THEN** each one renders with the dark interactive recipe

#### Scenario: Informational elements are light and not focusable
- **WHEN** badges, count chips, metadata chips, and attribution text are inspected
- **THEN** each one renders with the light informational recipe
- **AND** none is focusable or shows a pointer cursor

#### Scenario: Gold remains reserved
- **WHEN** a primary action, the selected tab, or another active state renders
- **THEN** it uses the gold accent instead of either neutral recipe

#### Scenario: Disabled controls stay recognizable
- **WHEN** an interactive control is disabled
- **THEN** it keeps the dark recipe at reduced emphasis and does not accept activation

#### Scenario: Both recipes meet contrast
- **WHEN** the pixel-sampled contrast audit measures text on both recipes over the brightest ground sample
- **THEN** every sample meets WCAG 2.2 AA

### Requirement: Brand uses the Title type style
The top status bar brand SHALL render "Shortlist" in the Title type style (Sora 800, clamp 1.5rem to 2rem) and SHALL stay centered with the board count in its region without wrapping.

#### Scenario: Brand renders at supported widths
- **WHEN** the board renders on any supported PC or TV viewport
- **THEN** the brand uses the Title style on one line, centered in its region with the board count

## MODIFIED Requirements

### Requirement: Sticky rails share a centered responsive grid
The top sticky bar and bottom command rail SHALL use the same width, gutters, and three-region `1fr / 2fr / 1fr` geometry. Every region of both surfaces, including the brand region, SHALL center its controls and SHALL NOT wrap onto a second row at a supported PC, TV ultrawide, or Mobile landscape viewport.

#### Scenario: Rails remain aligned at every supported width
- **WHEN** the board renders on PC, TV ultrawide, or Mobile landscape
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
The voter-count surface SHALL present the visible label `VOTERS`, a decrement control, the value, and an increment control as one integrated squircle-inspired capsule without a separate progress bar or progress-fill element. The decrement and increment controls SHALL reuse the rail vote-stepper recipe and size, and the value SHALL use the informational recipe.

#### Scenario: Budget renders at any supported viewport
- **WHEN** the board renders on desktop, TV, or Mobile landscape
- **THEN** the four budget elements share one aligned capsule and no progress track is visible

#### Scenario: Voter stepper matches the rail stepper
- **WHEN** the voter stepper and the rail vote stepper are measured on the same viewport
- **THEN** their buttons share fill, border, radius, and size, and both values use the informational recipe

#### Scenario: Voter controls have plain names
- **WHEN** assistive technology reads the voter controls
- **THEN** the group is named "Set the number of voters" and the buttons are named "Fewer voters" and "More voters"
