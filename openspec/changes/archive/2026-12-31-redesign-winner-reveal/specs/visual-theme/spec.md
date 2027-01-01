# Spec Delta

## ADDED Requirements

### Requirement: Winner results use one responsive hierarchy
The winner dialog SHALL present one emphasized winning region and one ranked results region. Wide viewports SHALL show those regions side by side, while portrait and narrow viewports SHALL stack them without clipping the full poster, identity, share, or any result row. The dialog SHALL reuse the existing glass, type, spacing, radius, and informational control recipes.

#### Scenario: Wide reveal shows the full result
- **WHEN** the winner dialog opens at a supported wide viewport
- **THEN** the winning region and ranked summary are visible side by side
- **AND** no result identity, vote count, or share is clipped

#### Scenario: Narrow reveal stacks without loss
- **WHEN** the winner dialog opens at a supported narrow or portrait viewport
- **THEN** the winning region and ranked summary stack
- **AND** the full 2:3 poster and every result row remain reachable by the dialog's scroll region

### Requirement: Winner emphasis uses existing tokens
Winner-only emphasis SHALL use the existing gold accent, pane, border, typography, radius, and motion tokens. The result surface SHALL NOT add application-authored emoji, confetti artwork, pictographic decoration, a new palette, or a new easing family. Reduced motion SHALL render the result without a reveal animation.

#### Scenario: Result is emphasized
- **WHEN** the completed winner tally is rendered
- **THEN** the winning region is distinguished through the existing gold accent and typography system

#### Scenario: Reduced motion is active
- **WHEN** a visitor requests reduced motion and opens the winner dialog
- **THEN** the result is visible immediately without rotation, translation, burst, or celebratory animation

#### Scenario: Decoration stays absent
- **WHEN** the repository inspects the winner component and styles
- **THEN** no application-authored emoji, confetti artwork, or pictographic reveal decoration is present
