# Spec Delta

## MODIFIED Requirements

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
