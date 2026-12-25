# voting Specification

## Purpose

Lets visitors distribute a budget of votes across the movie shortlist on the landing page, so the grid is ranked by preference without any backend.

## Requirements

### Requirement: Visitor sets the number of votes (vote budget)
The page SHALL include a section where the visitor chooses how many votes they have to distribute across the movies. The total allocated across all movies SHALL never exceed the chosen budget.

#### Scenario: Set the vote budget
- **WHEN** the visitor changes the vote budget control
- **THEN** the number of available votes updates to the chosen value

#### Scenario: Allocation is capped by the budget
- **WHEN** the visitor tries to allocate more votes than the budget allows
- **THEN** the extra vote is not applied and the total stays within the budget

#### Scenario: Lowering the budget trims excess votes
- **WHEN** the visitor lowers the budget below the currently allocated total
- **THEN** excess allocations are removed until the total fits the new budget

### Requirement: Vote counter is visible
Each movie card SHALL display a visible vote counter with controls to increase or decrease the votes allocated to that movie. The counter MUST update immediately when a vote is allocated or returned.

#### Scenario: Counter shows the net score
- **WHEN** a movie card renders
- **THEN** the card displays its current allocated votes as a visible counter

#### Scenario: Counter updates live
- **WHEN** the visitor increases or decreases a movie's allocated votes
- **THEN** the counter updates immediately to the new value

### Requirement: Only movies with loaded details are votable
Vote controls SHALL be disabled on any card whose details are not loaded — while they are loading or after loading has failed — and the vote counter MUST remain visible on those cards. Vote controls on a card whose details later load SHALL become usable again. A vote control MUST NOT change any allocation while its movie's details are not loaded, even when activated through a stale or programmatic interaction.

#### Scenario: Controls are disabled while details load or have failed
- **WHEN** a card's details are loading or have failed to load
- **THEN** its allocate and return vote controls are disabled and the vote counter remains visible on the card

#### Scenario: Disabled controls cannot allocate
- **WHEN** a vote control on a card whose details are not loaded is activated
- **THEN** no vote is allocated or removed, the vote total is unchanged, and persisted vote state is unchanged

#### Scenario: A retried card becomes votable again
- **WHEN** a card whose details failed is retried after a reload and its details load
- **THEN** its vote controls become usable again with zero votes allocated

### Requirement: Votes are freed when a movie cannot be tallied
When a movie's details have failed to load, any votes allocated to that movie SHALL be returned to the budget, and the freed votes SHALL be immediately re-allocatable to other movies. On page load, persisted votes attached to a movie whose details are not loaded SHALL be discarded before the board is first rendered. Votes freed this way MUST NOT be restored automatically if the movie's details load later.

#### Scenario: Failure frees the votes immediately
- **WHEN** a movie's details fail to load after votes were allocated to it
- **THEN** its allocated votes are returned to the budget, its counter shows zero, and the freed votes are allocatable to other movies without a page reload

#### Scenario: Freed votes update the navbar immediately
- **WHEN** votes are freed by a failed load during the session
- **THEN** the missing-votes pill and budget progress reflect the freed votes immediately, without a reload

#### Scenario: Legacy votes are discarded before first paint
- **WHEN** the page loads with persisted votes attached to a movie whose details are not loaded
- **THEN** those votes are discarded before the board is first rendered, and the missing-votes pill includes them from the first paint

#### Scenario: Votes are not restored on retry
- **WHEN** a movie whose votes were freed has its details load on a later reload
- **THEN** the movie becomes votable at zero votes and the freed budget remains available

### Requirement: Votes persist per browser
Votes and the vote budget SHALL persist across page reloads and browser sessions using local storage under the key `movieVotes.v1`, with no backend or user account. Vote state saved by the previous vanilla version of the site SHALL be restored unchanged. Background enrichment of a restored movie MUST NOT free, reset, or move its votes, including when enrichment fails.

#### Scenario: Votes survive a reload
- **WHEN** the visitor votes on movies and reloads the page
- **THEN** their votes and the resulting scores are restored

#### Scenario: Votes are per-browser
- **WHEN** a different browser loads the page
- **THEN** it starts with no votes from the first browser

#### Scenario: Votes saved by the previous version are restored
- **WHEN** the page loads with a `movieVotes.v1` value written by the previous version (`{ budget, byId }`) and a matching `shortlistBoard.v1`
- **THEN** the budget and every movie's allocated votes are restored, and the missing-votes pill reflects them from the first paint

#### Scenario: Failed enrichment keeps votes
- **WHEN** a restored ready movie holding votes fails background TMDB enrichment
- **THEN** the movie stays ready, keeps its votes, and the vote total is unchanged

#### Scenario: Invalid stored budget falls back to the default
- **WHEN** the stored budget is not an integer between 1 and 99
- **THEN** the budget falls back to the default of 10 and valid stored allocations are kept within it

### Requirement: Grid order is stable
The movie grid SHALL keep cards in the order they were added to the board. Allocating or returning votes MUST NOT move, reorder, or re-sort any card. Movies added later SHALL appear after movies added earlier.

#### Scenario: Voting does not move cards
- **WHEN** the visitor allocates or returns votes for any movie
- **THEN** every card keeps its current position in the grid

#### Scenario: New movies append to the grid
- **WHEN** a new movie is added to the board
- **THEN** its card appears after the existing cards

### Requirement: Winner is revealed on demand
The page SHALL provide a "Show winner" control in the site navbar that, when activated, tallies the allocated votes across every movie on the board whose details have loaded and opens a results modal showing the winning movie's card with its winning percentage and a votes summary listing every tallied movie with its vote count and share. Movies whose details are loading or have failed SHALL NOT be tallied, MUST NOT win, and MUST NOT appear in the results rows; percentages SHALL be computed over tallied movies only. While any part of the vote budget remains unallocated — including votes freed by a failed load — activating the button MUST NOT compute or reveal a winner; the page SHALL report how many votes are still missing as a toast. When no movie on the board has loaded details, activating the button MUST NOT compute or reveal a winner and SHALL report a distinct message that no movie can be revealed, different from the missing-votes and empty-board messages. The modal SHALL be dismissible (close control, Escape, backdrop) and close SHALL stop the celebration animation. The winner SHALL be the tallied movie with the most allocated votes, with ties broken in favor of the movie added to the board first. The control SHALL remain disabled while the board is empty.

#### Scenario: Revealing the winner with a full allocation
- **WHEN** the visitor has allocated the entire vote budget and activates the navbar "Show winner" control
- **THEN** a modal opens showing the winning movie's card, its winning percentage, and a summary of every tallied movie's votes and share

#### Scenario: Reveal is blocked while votes are missing
- **WHEN** part of the vote budget is unallocated and the visitor activates the navbar "Show winner" control
- **THEN** no modal opens and a toast states how many votes are still missing

#### Scenario: Non-ready movies are excluded from the tally
- **WHEN** the reveal runs while some cards' details are not loaded
- **THEN** those movies neither win nor appear in the results summary, and percentages are computed over tallied movies only

#### Scenario: Stripped votes stay missing until re-allocated
- **WHEN** votes were freed by a failed load and the visitor activates the navbar "Show winner" control
- **THEN** the reveal stays blocked and the toast counts those votes as still missing until they are allocated to movies whose details have loaded

#### Scenario: No loaded movies is reported distinctly
- **WHEN** every card on the board has details that are not loaded and the visitor activates the navbar "Show winner" control
- **THEN** no modal opens and a toast explains that no movie can be revealed, distinct from the missing-votes and empty-board messages

#### Scenario: Tie is broken by order added
- **WHEN** two or more movies tie for the most allocated votes at reveal time
- **THEN** the modal shows the movie added to the board first as the winner

#### Scenario: Modal closes and can be re-opened
- **WHEN** the visitor closes the results modal with the close control, Escape, or the backdrop
- **THEN** the modal closes, the celebration stops, and the navbar control can open it again with recalculated results

#### Scenario: Empty board keeps the control disabled
- **WHEN** the board has no movies
- **THEN** the navbar "Show winner" control is disabled

### Requirement: Votes-missing counter is visible in the navbar
The navbar SHALL display a persistent pill showing how many votes of the budget remain unallocated. The pill SHALL update immediately whenever votes are allocated, returned, trimmed by a budget change, or freed by removing a movie. When the entire budget is allocated, the pill SHALL switch to a distinct ready state indicating no votes are missing.

#### Scenario: Pill shows the missing count while voting
- **WHEN** part of the vote budget is unallocated
- **THEN** the navbar pill shows the number of missing votes

#### Scenario: Pill updates live on every vote change
- **WHEN** the visitor allocates, returns, or frees votes (including by removing a movie or changing the budget)
- **THEN** the pill's count updates immediately without a page reload

#### Scenario: Pill signals readiness at full allocation
- **WHEN** the entire vote budget is allocated
- **THEN** the pill switches to a distinct ready state instead of showing a missing count
