# Spec Delta

## ADDED Requirements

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
