# Spec Delta

## MODIFIED Requirements

### Requirement: Panel reflows the carousel without losing selection
Opening or closing the panel SHALL change the visible-card count by exactly one, SHALL keep every card's size unchanged, and SHALL keep the selected title on screen.

#### Scenario: Details opens on 16:9
- **WHEN** the panel opens in a 16:9 viewport showing three cards
- **THEN** the carousel shows two cards beside the panel, including the selected card, at their unchanged size

#### Scenario: Details opens on ultrawide
- **WHEN** the panel opens in a wide viewport showing N cards
- **THEN** N minus one cards remain visible at their unchanged size and the selected card keeps its insertion position
