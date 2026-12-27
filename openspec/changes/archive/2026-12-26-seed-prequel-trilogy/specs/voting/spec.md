# Spec Delta

## ADDED Requirements

### Requirement: Seeded cards use the normal vote budget
The three first-visit seed cards SHALL start with zero allocated votes, SHALL be selected and voted exactly like user-added cards, and SHALL affect readiness, winner tally, Remove, and Clear all through the same state rules.

#### Scenario: Seed begins with four votes available
- **WHEN** a fresh visitor starts with the three seed cards and the default budget
- **THEN** the vote state allocates zero votes and reports four votes left

#### Scenario: Votes can be distributed across the trilogy
- **WHEN** the visitor allocates votes among the three ready seed cards
- **THEN** the same budget cap, decrement, tie-break, and winner rules apply

#### Scenario: A seeded card fails
- **WHEN** one seed card remains unready
- **THEN** it cannot accept votes and any freed budget follows the normal failure rules
