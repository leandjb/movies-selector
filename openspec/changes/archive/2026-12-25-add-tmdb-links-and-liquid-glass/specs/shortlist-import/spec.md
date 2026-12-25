# Spec Delta

## MODIFIED Requirements

### Requirement: Paste an IMDb link adds a movie card instantly
The page SHALL provide an input where the visitor pastes an IMDb title link or a TMDB title link and submits it (button or Enter). An IMDb link SHALL create a movie card immediately upon submission, before any details have loaded. A TMDB link SHALL create its card as soon as TMDB has resolved the title's IMDb id. Submitting text that contains neither kind of link MUST NOT create a card and MUST show an error message.

#### Scenario: Valid link creates a card immediately
- **WHEN** the visitor submits an input containing an IMDb title link for a movie not yet on the board and the board is below its limit
- **THEN** a new card for that movie appears on the board immediately, before details finish loading

#### Scenario: Valid TMDB link creates a card once resolved
- **WHEN** the visitor submits a TMDB title link for a movie not yet on the board and TMDB resolves its IMDb id
- **THEN** a new card for that movie appears on the board and the submission shows progress until it does

#### Scenario: Invalid link is rejected
- **WHEN** the visitor submits input that contains neither an IMDb title link nor a TMDB title link
- **THEN** no card is created and an error message is shown

#### Scenario: Duplicate link is rejected
- **WHEN** the visitor submits an IMDb or TMDB title link for a movie already on the board
- **THEN** no new card is created and a duplicate message is shown
