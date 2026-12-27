# Spec Delta

## ADDED Requirements

### Requirement: Board has an accessible name without a visual H1
The board SHALL expose a stable accessible name after the visible `Your movie board` heading is removed. Visible branding SHALL NOT depend on duplicated heading text.

#### Scenario: Board is named for assistive technology
- **WHEN** the landing page is audited or navigated
- **THEN** the board landmark has a non-empty accessible name and no visible duplicate board title is present

### Requirement: D-pad can reach the complete top status bar
D-pad-equivalent navigation SHALL allow a visitor to move predictably among cards, the command rail, vote-budget controls, and the readiness or winner action. Horizontal movement SHALL traverse controls in visual order, and vertical movement SHALL cross board zones without losing the selected card.

#### Scenario: Winner is reached after card voting
- **WHEN** the last vote is allocated from the command rail and readiness becomes complete
- **THEN** directional navigation can reach and activate `Show winner` without Tab

#### Scenario: Budget is reached from the board
- **WHEN** focus is on a board card or command-rail control
- **THEN** Up navigation reaches the declared top-bar zone and keeps the focus indicator fully visible

### Requirement: Shell edge focus is not clipped
The budget, readiness, carousel card, command rail, and winner modal controls SHALL retain all four focus edges at viewport and scroll boundaries.

#### Scenario: Edge-aligned shell controls are focused
- **WHEN** browser geometry checks focus first and last controls in the shell
- **THEN** no focus edge is clipped by a pane, carousel, sticky rail, or modal boundary
