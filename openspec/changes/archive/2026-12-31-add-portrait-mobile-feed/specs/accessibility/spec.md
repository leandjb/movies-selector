# Spec Delta

## REMOVED Requirements

### Requirement: Portrait mode provides an actionable landscape instruction
**Reason**: Portrait is now a supported layout through the vertical feed. Only short landscape viewports are unsupported.
**Migration**: Use "Short landscape viewports provide an actionable upright instruction".

## ADDED Requirements

### Requirement: Short landscape viewports provide an actionable upright instruction
Landscape viewports at most 500px tall SHALL show a legible instruction reading "Turn your phone upright to use the board." with a geometric upright-device shape and no emoji. Board actions SHALL be withheld until a supported orientation returns, and votes, selection, and an open card back SHALL be preserved.

#### Scenario: Phone is turned sideways
- **WHEN** an 844x390 viewport renders the page
- **THEN** the upright instruction is visible and no board action is reachable by pointer, touch, keyboard, or D-pad

#### Scenario: Phone returns upright
- **WHEN** the same session returns to 390x844 after showing the instruction
- **THEN** the feed shows the same selection, votes, and card face as before rotation
