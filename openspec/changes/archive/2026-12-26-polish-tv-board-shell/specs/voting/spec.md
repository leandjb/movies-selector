# Spec Delta

## ADDED Requirements

### Requirement: Vote readiness changes from status to action
The top status bar SHALL show `X votes left` as passive status while votes remain. After the complete budget is allocated, the same fixed region SHALL change to a focusable `Show winner` action with the primary gold treatment.

#### Scenario: Votes remain
- **WHEN** one or more votes are unallocated
- **THEN** the readiness region shows the remaining count, is not focusable as an action, and does not open results

#### Scenario: All votes are allocated
- **WHEN** the last available vote is allocated to a loaded movie
- **THEN** the region changes to a gold `Show winner` action that opens the winner result when activated

#### Scenario: A vote is returned after readiness
- **WHEN** a vote is removed after all votes were allocated
- **THEN** the region returns to passive remaining-vote status and the winner action is no longer available

### Requirement: Readiness uses automatic slider-like feedback
The readiness component SHALL visually slide between incomplete and complete states, but it MUST NOT behave as a user-operated switch or checkbox. The transition SHALL preserve a fixed layout width and SHALL be removed when reduced motion is requested.

#### Scenario: Readiness completes
- **WHEN** the remaining count becomes zero
- **THEN** the indicator moves to the completed state without changing the component's dimensions

#### Scenario: Reduced motion is active
- **WHEN** the visitor requests reduced motion and readiness changes
- **THEN** the text, color, and action state update without transition animation
