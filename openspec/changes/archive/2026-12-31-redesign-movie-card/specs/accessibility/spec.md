# Spec Delta

## ADDED Requirements

### Requirement: Card accessible names include slot and metadata
Each card's accessible name SHALL state its slot, the board size, the complete title, the year or `No year`, and the score or `No score`, as in "Slot 3 of 6, Heat, 1995, TMDB score 8.0". Visual badges SHALL be hidden from assistive technology so nothing is announced twice. Selection SHALL remain exposed through `aria-selected`.

#### Scenario: A truncated title is announced in full
- **WHEN** assistive technology reads a card whose visible title is truncated
- **THEN** the accessible name contains the complete title, slot, year, and score

#### Scenario: Axe audit passes
- **WHEN** the axe-core audit runs on a board with selected, unselected, scored, and unscored cards
- **THEN** it reports no violations
