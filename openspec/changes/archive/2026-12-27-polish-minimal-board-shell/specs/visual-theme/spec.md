# Spec Delta

## ADDED Requirements

### Requirement: Interactive focus uses one inset gold line
Interactive controls and selected cards SHALL share one solid gold focus indicator that remains inside the control's rounded geometry and uses a contrasting separation layer. The indicator MUST NOT depend on an external outline offset for visibility.

#### Scenario: Focus recipe is consistent
- **WHEN** a button, input, card, tab, chip, or dialog control receives focus
- **THEN** the same gold line recipe identifies all four sides with no asymmetric gap

#### Scenario: Focus does not overlap neighbors
- **WHEN** focused controls are rendered next to one another
- **THEN** neither the focus line nor its separator extends into the neighboring hit target

