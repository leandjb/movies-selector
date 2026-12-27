# Spec Delta

## MODIFIED Requirements

### Requirement: Remaining-vote status and reveal action share one stable slot
The top bar SHALL reserve one fixed-size native button with `id="show-winner"`. While votes remain, that button SHALL be disabled and show the passive remaining-vote count; at full allocation, the same button SHALL be enabled and show `Show winner` without another wrapper or status node changing identity.

#### Scenario: Votes remain
- **WHEN** one or more votes are unallocated
- **THEN** the `#show-winner` button shows `X votes left`
- **AND** the button is disabled, omitted from the focus path, and cannot reveal results

#### Scenario: Full allocation enables reveal
- **WHEN** the last available vote is allocated to a loaded movie
- **THEN** the same `#show-winner` button shows `Show winner`
- **AND** the button is enabled and its dimensions do not change

#### Scenario: A vote is returned after readiness
- **WHEN** a vote is removed after the budget was fully allocated
- **THEN** the same `#show-winner` button returns to disabled `X votes left` state
- **AND** the live status announces the new remaining count

#### Scenario: Readiness has one control identity
- **WHEN** the board page renders in either readiness state
- **THEN** exactly one `#show-winner` control exists
- **AND** no `#readiness` wrapper or `#readiness-status` child exists
