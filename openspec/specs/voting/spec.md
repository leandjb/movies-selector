# voting Specification

## Purpose

Lets visitors distribute a budget of votes across the movie shortlist on the landing page, so the grid is ranked by preference without any backend.

## Requirements

### Requirement: Visitor sets the number of votes (vote budget)
The top status bar SHALL include a Voters control where the visitor chooses an integer total from 1 through 16, with a default of 4. The total represents one vote per voter without identifying or tracking individual voters. The total allocated across all movies SHALL never exceed the chosen budget. No vote-budget dialog SHALL exist.

#### Scenario: Set the vote budget
- **WHEN** the visitor activates More voters or Fewer voters within 1 through 16
- **THEN** the available vote budget updates to that value

#### Scenario: Default budget
- **WHEN** no valid vote state exists for the browser
- **THEN** the initial vote budget is 4

#### Scenario: Allocation is capped by the budget
- **WHEN** the visitor tries to allocate more votes than the chosen budget allows
- **THEN** the extra vote is not applied and the total stays within the budget

#### Scenario: Lowering the budget previews excess votes
- **WHEN** the visitor lowers the voter count below the currently allocated total
- **THEN** no preview dialog opens
- **AND** the remaining-vote status reflects the new total immediately

#### Scenario: Lowering the budget trims excess votes
- **WHEN** the visitor applies a budget below the currently allocated total
- **THEN** excess allocations are removed until the total fits the new budget

#### Scenario: Migration copy uses the voter term
- **WHEN** restored vote state is migrated to the 1-16 range
- **THEN** the toast reads "Voters reset to 16 and extra votes were removed."

### Requirement: Vote counter is visible
The selected-card command rail SHALL display a visible vote counter with controls to decrease and increase the votes allocated to the selected movie. The counter MUST update immediately, and the rail SHALL bind its accessible names and actions to the selected movie.

#### Scenario: Counter shows the net score
- **WHEN** a movie is selected in the carousel
- **THEN** the rail displays that movie's current allocated votes

#### Scenario: Counter updates live
- **WHEN** the visitor increases or decreases the selected movie's votes
- **THEN** the rail updates immediately to the new value and the card selection remains unchanged

#### Scenario: No-vote state remains visible
- **WHEN** the selected movie has zero votes
- **THEN** the rail displays zero and the decrease control is disabled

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
Votes and the vote budget SHALL persist across page reloads and browser sessions using local storage under the key `movieVotes.v1`, with no backend or user account. Vote state saved by compatible earlier versions SHALL be restored within the new 1-16 constraint. Background enrichment of a restored movie MUST NOT free, reset, or move its votes, including when enrichment fails.

#### Scenario: Votes survive a reload
- **WHEN** the visitor votes on movies and reloads the page
- **THEN** the migrated votes and resulting scores are restored

#### Scenario: Votes are per-browser
- **WHEN** a different browser loads the page
- **THEN** it starts with no votes from the first browser

#### Scenario: Votes saved by the previous version are restored
- **WHEN** the page loads compatible `movieVotes.v1` data with a budget from 1 through 16
- **THEN** the budget and every allocated vote are restored, and the missing-votes indicator reflects them from first paint

#### Scenario: Budget above the new maximum is migrated
- **WHEN** the page loads a legacy stored budget from 17 through 99
- **THEN** the budget is migrated to 16, excess allocated votes are trimmed, and a one-time notice explains the migration

#### Scenario: Invalid stored budget falls back to the default
- **WHEN** the stored budget is malformed, not an integer, or below 1
- **THEN** the budget falls back to 4 and valid allocations remain bounded by 4

#### Scenario: Failed enrichment keeps votes
- **WHEN** a restored ready movie holding votes fails background TMDB enrichment
- **THEN** the movie stays ready, keeps its votes, and the vote total is unchanged

### Requirement: Grid order is stable
The horizontal carousel SHALL keep cards in the order added to the board. Allocating votes, opening Details, or changing the visible card count MUST NOT move, reorder, or re-sort any card.

#### Scenario: Voting does not move cards
- **WHEN** the visitor allocates or returns votes for any movie
- **THEN** every card keeps its insertion position in the carousel

#### Scenario: New movies append to the grid
- **WHEN** a new movie is added to the board
- **THEN** its card appears after the existing cards and the current selection is preserved unless the board was empty

#### Scenario: Details reflow preserves order
- **WHEN** the Details panel opens and the number of visible cards changes
- **THEN** the same cards remain in insertion order and the selected card remains visible

### Requirement: Winner is revealed on demand
The page SHALL provide a "Show winner" control in the site navbar that, when activated, tallies the allocated votes across every movie on the board whose details have loaded and opens a results dialog showing the winning movie's poster, title, year, vote count, winning percentage, and a ranked summary listing every tallied movie with its vote count and share. Movies whose details are loading or have failed SHALL NOT be tallied, MUST NOT win, and MUST NOT appear in the results rows; percentages SHALL be computed over tallied movies only. While any part of the vote budget remains unallocated — including votes freed by a failed load — activating the button MUST NOT compute or reveal a winner; the page SHALL report how many votes are still missing as a toast. When no movie on the board has loaded details, activating the button MUST NOT compute or reveal a winner and SHALL report a distinct message that no movie can be revealed, different from the missing-votes and empty-board messages. The dialog SHALL be dismissible with Close, Escape, Back, or the backdrop, and closing it SHALL remove reveal-only state. The winner SHALL be the tallied movie with the most allocated votes, with ties broken in favor of the movie added to the board first. The control SHALL remain disabled while the board is empty.

#### Scenario: Revealing the winner with a full allocation
- **WHEN** the visitor has allocated the entire vote budget and activates the navbar "Show winner" control
- **THEN** a dialog opens showing the winning poster, title, year, vote count, winning percentage, and a ranked summary of every tallied movie's votes and share

#### Scenario: Reveal is blocked while votes are missing
- **WHEN** part of the vote budget is unallocated and the visitor activates the navbar "Show winner" control
- **THEN** no dialog opens and a toast states how many votes are still missing

#### Scenario: Non-ready movies are excluded from the tally
- **WHEN** the reveal runs while some cards' details are not loaded
- **THEN** those movies neither win nor appear in the results summary, and percentages are computed over tallied movies only

#### Scenario: Stripped votes stay missing until re-allocated
- **WHEN** votes were freed by a failed load and the visitor activates the navbar "Show winner" control
- **THEN** the reveal stays blocked and the toast counts those votes as still missing until they are allocated to movies whose details have loaded

#### Scenario: No loaded movies is reported distinctly
- **WHEN** every card on the board has details that are not loaded and the visitor activates the navbar "Show winner" control
- **THEN** no dialog opens and a toast explains that no movie can be revealed, distinct from the missing-votes and empty-board messages

#### Scenario: Tie is broken by order added
- **WHEN** two or more movies tie for the most allocated votes at reveal time
- **THEN** the dialog shows the movie added to the board first as the winner

#### Scenario: Modal closes and can be re-opened
- **WHEN** the visitor closes the results dialog with Close, Escape, Back, or the backdrop
- **THEN** the dialog closes, reveal-only state is removed, focus returns to Show winner, and reopening recalculates current results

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

### Requirement: Vote controls apply to the selected movie
The bottom rail's vote controls SHALL act only on the currently selected movie, and their accessible names SHALL include that movie's title or bounded fallback label.

#### Scenario: Select another movie
- **WHEN** carousel selection changes from one movie to another
- **THEN** the vote controls and count switch to the new selection before the controls accept activation

#### Scenario: Stale control activation is ignored
- **WHEN** a queued or programmatic vote activation refers to a card that is no longer selected
- **THEN** the action MUST NOT allocate or remove votes from the wrong movie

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

### Requirement: Vote budget is controlled from the top bar
The vote budget SHALL be adjustable directly from the top sticky bar without opening a modal. Its value, remaining count, and allocation progress SHALL update immediately while the same 1-16 budget constraints and trimming behavior remain in force.

#### Scenario: Budget changes in the top bar
- **WHEN** the visitor activates Fewer or More in the top bar
- **THEN** the displayed budget and remaining-vote region update immediately
- **AND** the existing budget range and excess-vote trimming rules remain applied

#### Scenario: No budget modal is required
- **WHEN** the visitor changes the budget
- **THEN** no vote-budget dialog opens
- **AND** focus remains on the activated budget control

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

### Requirement: Readiness changes preserve focus
Changing from remaining-vote status to `Show winner` SHALL NOT move focus automatically. The vote control that caused the change SHALL remain focused, and the winner action SHALL become reachable through the normal top-bar keyboard and D-pad order.

#### Scenario: Last vote is assigned by keyboard
- **WHEN** a keyboard user assigns the last vote
- **THEN** focus remains on the vote control
- **AND** a live region announces that `Show winner` is ready

#### Scenario: Winner is reachable after completion
- **WHEN** the visitor navigates from the completed voting controls
- **THEN** the winner action is reachable with visible focus and Enter activation

### Requirement: Budget presentation no longer uses a progress bar
The vote-budget controls SHALL communicate the current budget through the visible value and remaining-vote readiness state. The page SHALL NOT expose a budget progressbar or a fill element for votes given.

#### Scenario: Budget changes without a progress element
- **WHEN** a visitor increments or decrements the vote budget
- **THEN** the numeric value and remaining-vote state update without creating a progressbar or fill node

### Requirement: Winner readiness remains derived and D-pad reachable
Winner readiness SHALL continue to derive from the allocated total and available loaded movies, but the actionable state SHALL be reachable through the board D-pad route without changing focus ownership automatically.

#### Scenario: Last vote keeps vote-control focus
- **WHEN** a visitor assigns the final vote with Enter or D-pad activation
- **THEN** focus remains on the vote control, readiness is announced, and `Show winner` becomes reachable

#### Scenario: Readiness is incomplete
- **WHEN** votes remain unallocated
- **THEN** the winner action is absent from the focus path and no reveal can occur
