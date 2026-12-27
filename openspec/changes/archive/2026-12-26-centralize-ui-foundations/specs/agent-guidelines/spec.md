# Spec Delta

## ADDED Requirements

### Requirement: Guide mandates strict TypeScript UI-controller architecture
The root guide SHALL require interactive UI state to use strict TypeScript and object-oriented classes for cohesive controllers or Astro web-component behavior, while pure deterministic domain logic MAY remain functional.

#### Scenario: Architecture rule is present
- **WHEN** the automated repository guard reads `AGENTS.md`
- **THEN** it finds a rule requiring strict TypeScript and stateful object-oriented controllers without requiring framework runtime dependencies

#### Scenario: Pure domain logic remains allowed
- **WHEN** a pure validation or domain module is implemented with functions
- **THEN** the guide permits that structure when the module has no persistent UI lifecycle or DOM state

### Requirement: Guide mandates centralized bounded-data policy
The root guide SHALL require external inputs, remote responses, restored storage, rendered lists, and asynchronous queues to use shared validated limits before parsing or DOM creation.

#### Scenario: Bounded-data rule is present
- **WHEN** the automated repository guard reads `AGENTS.md`
- **THEN** it finds rules covering input length, response size, restored collection size, concurrency, retry, timeout, and cancellation

#### Scenario: Bounded-data behavior is tested
- **WHEN** a change introduces or modifies a bounded input or remote response path
- **THEN** its tasks include failing automated tests for the accepted boundary and oversized cases

### Requirement: Guide keeps automated D-pad verification mandatory
The root guide SHALL require every new TV focus surface, dialog, panel, carousel, list, and destructive action to prove keyboard and D-pad-equivalent navigation through automated tests.

#### Scenario: D-pad rules are stated
- **WHEN** the automated repository guard reads `AGENTS.md`
- **THEN** it finds the terms `D-pad`, `Enter`, `Escape`, focus return, and visible focus

#### Scenario: Manual navigation is not an acceptance step
- **WHEN** a change adds spatial navigation
- **THEN** the guide and tasks require browser or jsdom automation rather than a human verification step
