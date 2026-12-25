# shortlist-import Specification

## Purpose

Lets visitors build the movie board themselves from IMDb title links — pasting one link for an instant card or importing a gist of links in bulk — under a hard cap of 9 cards, with a confirmed clear-all reset.

## Requirements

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

### Requirement: Import reports a summary
After a gist import or a paste submission, the page SHALL report what happened as a transient toast notification: how many movies were added, how many were duplicates, how many lines or submissions were invalid, and how many were skipped because the board was full. Error feedback (invalid link, board full, gist failures) SHALL also surface as a toast. Toasts SHALL be transient (auto-dismiss) and MUST NOT rely on the removed inline status bar.

#### Scenario: Mixed import result is reported
- **WHEN** a gist import finishes with some movies added, some duplicates, some invalid lines, and some skipped for the board limit
- **THEN** a toast states the count of each outcome

#### Scenario: Error feedback surfaces as a toast
- **WHEN** the visitor submits text with no valid IMDb link or a gist import fails
- **THEN** an error toast appears and no inline status region is required

#### Scenario: Toasts auto-dismiss
- **WHEN** a toast is shown
- **THEN** it disappears on its own after a bounded time without requiring interaction

### Requirement: Board holds at most 9 movies
The board SHALL contain at most 9 movie cards at any time. A paste submission that would exceed the limit MUST be rejected with a message. A gist import SHALL fill only the remaining free slots and report the skipped count. The page SHALL show a live count of cards against the limit.

#### Scenario: Paste rejected when the board is full
- **WHEN** the board holds 9 movies and the visitor submits a valid new IMDb link
- **THEN** no card is created and a board-full message is shown

#### Scenario: Import stops at the limit
- **WHEN** a gist import contains more unique new movies than free slots remain
- **THEN** cards are created only up to the limit and the summary reports the number skipped

#### Scenario: Counter reflects the board size
- **WHEN** the number of cards on the board changes
- **THEN** the displayed count shows the current number of movies out of 9

### Requirement: Cards hydrate with fetched IMDb data
Each card SHALL display the portrait, title, and release year of the movie identified by its IMDb title id, resolved from TMDB first and IMDb as fallback, plus the TMDB score when TMDB resolved it. While details are loading the card SHALL show a loading placeholder. If details cannot be fetched, the card MUST remain with placeholder dashes and MUST NOT display a fabricated title, year, or score.

#### Scenario: Card fills in after details load
- **WHEN** details for an added movie finish loading successfully from TMDB
- **THEN** the card shows the movie's portrait, title, release year, and score

#### Scenario: Fallback card omits the score
- **WHEN** details for an added movie load from the IMDb fallback
- **THEN** the card shows the portrait, title, and release year, and no score

#### Scenario: Card shows placeholders while loading
- **WHEN** a card has been created but its details have not yet loaded
- **THEN** the card shows a loading state instead of blank or broken content

#### Scenario: Failed fetch leaves placeholders
- **WHEN** details for a card cannot be fetched
- **THEN** the card remains on the board with placeholder dashes for the missing values

### Requirement: Cards show a year badge and an IMDb link
Each hydrated card SHALL display a badge row with the release year, the TMDB score when available, an "IMDb" link to the title's IMDb page, a "TMDB" link to the title's TMDB page when TMDB resolved it, and a "Details" link to the movie's details page. External links MUST use `target="_blank"` with `rel="noopener noreferrer"`. The details link MUST open in the same tab.

#### Scenario: Hydrated card shows the full badge row
- **WHEN** a card's details load from TMDB
- **THEN** the badge row shows the year, the score, an IMDb link, a TMDB link, and a Details link

#### Scenario: IMDb-fallback card omits TMDB items
- **WHEN** a card's details load from the IMDb fallback
- **THEN** the badge row shows the year, an IMDb link, and a Details link, and shows neither a score nor a TMDB link

#### Scenario: IMDb link opens safely in a new tab
- **WHEN** the visitor activates a card's IMDb link
- **THEN** the movie's IMDb title page opens in a new tab without granting the page access to the opener context

#### Scenario: TMDB link opens safely in a new tab
- **WHEN** the visitor activates a card's TMDB link
- **THEN** the movie's TMDB page opens in a new tab without granting the page access to the opener context

#### Scenario: Details link stays in the tab
- **WHEN** the visitor activates a card's Details link
- **THEN** the movie's details page opens in the same tab

#### Scenario: Badge row renders even when details fail
- **WHEN** a card's details cannot be fetched
- **THEN** the year shows a placeholder while the IMDb link and the Details link still render from the movie's id

### Requirement: Remove a single movie from the board
Each movie card SHALL provide a remove control (an "X" button) that, when activated, removes only that movie from the board immediately, without a confirmation dialog. Removing a movie SHALL also remove any votes allocated to that movie. The removal SHALL persist across page reloads. A movie that has been removed MAY be added again by submitting its link.

#### Scenario: Remove control deletes only its card
- **WHEN** the visitor activates the remove control on a card
- **THEN** that card is removed from the board and the other cards and their votes remain unchanged

#### Scenario: Votes are freed
- **WHEN** a movie with allocated votes is removed
- **THEN** its votes are deleted and the remaining vote budget increases accordingly

#### Scenario: Removal persists across reload
- **WHEN** the visitor removes a movie and reloads the page
- **THEN** the movie and its votes remain removed

#### Scenario: Removed movie can be added again
- **WHEN** the visitor submits an IMDb link for a movie that was previously removed
- **THEN** a new card is created for it instead of being rejected as a duplicate

#### Scenario: Last removal restores the empty state
- **WHEN** the last card on the board is removed
- **THEN** the board shows its empty state and the clear-all and show-winner controls are disabled

#### Scenario: Accessible remove control
- **WHEN** a card renders
- **THEN** its remove control has an accessible name identifying that movie and is operable by keyboard, and after removal focus moves to a keyboard-reachable target

### Requirement: Board persists per browser
The board (movies and their fetched details) SHALL persist across page reloads using local storage under the key `shortlistBoard.v1`, with no backend or account. On load, the page SHALL restore the persisted board, including boards saved by the previous vanilla version of the site; movies whose details never loaded MAY be retried. Unknown or malformed stored entries SHALL be discarded without breaking the rest of the board.

#### Scenario: Board survives a reload
- **WHEN** the visitor builds a board and reloads the page
- **THEN** the same movies and their details are restored

#### Scenario: Board saved by the previous version is restored
- **WHEN** the page loads with a `shortlistBoard.v1` value written by the previous version (entries with `id`, `title`, `year`, `rating`, `posterUrl`, `status`)
- **THEN** every movie appears in the same order with its stored title, year, and poster, and keeps its stored status

#### Scenario: Legacy movies are enriched in the background
- **WHEN** a restored ready movie has no TMDB data
- **THEN** the page fetches its TMDB details through the queue and adds the score and TMDB link when found, without changing the card's order or ready status

#### Scenario: Malformed entries are discarded
- **WHEN** the stored board contains an entry without a string `id` alongside valid entries
- **THEN** the invalid entry is dropped and every valid entry is restored

### Requirement: Clear all erases the board after confirmation
The page SHALL provide a "Clear all" control that opens a confirmation dialog before any data is destroyed. Confirming the dialog SHALL remove every movie card and the votes allocated to them. Dismissing the dialog (cancel button, Esc key, or activating the backdrop) SHALL leave the board unchanged. The dialog SHALL trap keyboard focus while open and restore focus to the "Clear all" control when closed.

#### Scenario: Confirming erases everything
- **WHEN** the visitor activates "Clear all" and confirms the dialog
- **THEN** all movie cards and their votes are removed and the board shows its empty state

#### Scenario: Canceling keeps the board
- **WHEN** the visitor opens the confirmation dialog and dismisses it with cancel, Esc, or the backdrop
- **THEN** every movie card and its votes remain unchanged

#### Scenario: Clear all is inert on an empty board
- **WHEN** the board has no movies
- **THEN** the "Clear all" control is disabled

### Requirement: Empty board state
When the board has no movies, the page SHALL show an inviting empty state that directs the visitor to paste a link or import a gist. The show-winner control SHALL be disabled while the board is empty.

#### Scenario: First visit shows an empty board
- **WHEN** the page loads with no persisted movies
- **THEN** the board shows the empty state and the show-winner control is disabled

### Requirement: Import from a GitHub gist
The page SHALL provide a gist import field that accepts a GitHub gist URL, a bare gist ID, or a GitHub username, together with an Import button. On submit with a URL or bare ID, the page SHALL fetch the gist directly from GitHub in the browser (no proxy, no key), read the gist's text file, and submit its content through the same add pipeline as a TXT import: duplicates rejected, the board limit enforced, links added in file order, and a summary reported. On submit with a GitHub username, the page SHALL present a pickable list of that user's importable public gists, and importing the gist chosen from that list SHALL flow through the same add pipeline. Gist import SHALL merge into the current board and MUST NOT clear it. If the reference cannot be parsed, the fetch fails, the gist does not exist, the gist contains no readable text file, or GitHub rate-limits the request, the page MUST show an error message and leave the board unchanged.

#### Scenario: Gist URL imports its links
- **WHEN** the visitor submits a gist URL whose text file contains IMDb links
- **THEN** the links are added to the board in file order and a summary of the import is reported

#### Scenario: Bare gist ID is accepted
- **WHEN** the visitor submits just the gist ID instead of the full URL
- **THEN** the gist is fetched and imported the same as a full URL

#### Scenario: Username resolves to a gist list
- **WHEN** the visitor submits a GitHub username that has at least one importable public gist
- **THEN** a pickable list of that user's importable public gists is shown instead of importing immediately

#### Scenario: Chosen gist imports through the same pipeline
- **WHEN** the visitor picks a gist from the username list
- **THEN** its links are added to the board in file order with duplicates rejected and the limit enforced, and a summary of the import is reported

#### Scenario: Movies already on the board are not duplicated
- **WHEN** a gist contains links for movies already on the board
- **THEN** no duplicate cards are created and the summary reports them as duplicates

#### Scenario: Board limit still applies
- **WHEN** a gist contains more new movies than free board slots remain
- **THEN** only the free slots are filled and the summary reports the skipped count

#### Scenario: Gist without a readable text file
- **WHEN** the fetched gist contains no text file
- **THEN** an error message is shown and the board is unchanged

#### Scenario: Fetch failure is reported
- **WHEN** the gist request fails because of a network error, a missing gist, or GitHub rate limiting
- **THEN** an error message is shown and the board is unchanged

### Requirement: Find gists by GitHub username
The page SHALL let the visitor discover gists by submitting a GitHub username: it SHALL fetch that user's public gists from GitHub with unauthenticated, keyless requests, list only the gists that contain a text file, and show each listed gist with enough information to identify it (description or file name, and date). The list SHALL be a pickable set of controls operable by keyboard and TV remote D-pad with a visible focus state, and activating an entry SHALL import that gist. The page MUST NOT embed or preconfigure any GitHub username in its code or assets. If the username does not exist, the request fails, GitHub rate-limits the request, or the user has no gist with a text file, the page MUST show an error message, import nothing, and leave the board unchanged.

#### Scenario: Picklist shows importable gists only
- **WHEN** a valid username is submitted and the user's public gists include gists with and without a text file
- **THEN** the list shows only the gists that contain a text file, each identified by description or file name and date

#### Scenario: Picklist is D-pad operable
- **WHEN** the picklist is displayed
- **THEN** each entry is focusable in order with a visible focus state and activating the focused entry imports that gist

#### Scenario: Unknown username is reported
- **WHEN** the submitted username does not match a GitHub user
- **THEN** an error message is shown, no list is shown, and the board is unchanged

#### Scenario: No importable gists is reported
- **WHEN** the submitted username exists but none of its public gists contains a text file
- **THEN** an error message is shown and the board is unchanged

#### Scenario: Discovery request failure is reported
- **WHEN** the gist list request fails because of a network error or GitHub rate limiting
- **THEN** an error message is shown and the board is unchanged

### Requirement: Remembered gist username
The page SHALL persist the last successfully submitted gist username in that browser's local storage and prefill the username field with it on return visits. The stored value SHALL be cleared or ignored if the visitor submits a different username. No GitHub username SHALL be hardcoded in the site.

#### Scenario: Username survives a reload
- **WHEN** the visitor submits a username and later reloads the page
- **THEN** the username field is prefilled with that username

#### Scenario: New username replaces the stored one
- **WHEN** the visitor submits a different username than the stored one
- **THEN** the stored value is replaced by the newly submitted username

### Requirement: Board controls live in the navbar and hero control column
The page SHALL present its board controls in a glass navbar and a hero control column instead of a mid-page toolbar: the navbar SHALL hold the brand, a live board-count chip (current movies against the limit), a votes-missing pill, and the show-winner control; the hero's right-hand column SHALL stack the vote-budget control (stepper with a progress bar of votes given and votes left), the add-by-IMDb-link form, and the gist import form. No mid-page status bar SHALL remain; the clear-all control SHALL sit as a small quiet control at the edge of the board section.

#### Scenario: Navbar holds brand, count, pill, and reveal
- **WHEN** the page loads
- **THEN** the navbar shows the brand, the board-count chip, the votes-missing pill, and the show-winner button

#### Scenario: Hero column stacks the three controls
- **WHEN** the page loads
- **THEN** the vote budget, add-by-link form, and gist import appear stacked in the hero's control column

#### Scenario: Budget progress is visible
- **WHEN** votes are allocated or returned
- **THEN** the budget control's progress bar and remaining-votes label update to reflect votes given and votes left

#### Scenario: Clear all sits at the board edge
- **WHEN** the board has at least one movie
- **THEN** a small clear-all control is reachable at the board section's edge, and it keeps its confirmation-dialog behavior

### Requirement: Broken posters fall back to a placeholder
If a movie's poster image fails to load, the card SHALL show a placeholder poster in place of the broken image while the rest of the fetched details remain displayed.

#### Scenario: Poster URL fails to load
- **WHEN** a card's poster image cannot be loaded
- **THEN** the card shows a placeholder poster and keeps its title and year

### Requirement: Localized IMDb title links are accepted
The shared add pipeline SHALL accept IMDb title links that include a locale path segment between the domain and `title/` (for example `/it/`, `/es/`, `/pt-br/`) and SHALL create the same movie card that the canonical (non-localized) form of the link would create. This SHALL apply to both paste submission and gist/TXT import, which share the pipeline. A localized link SHALL resolve to the same movie identity as its canonical form, so duplicate detection works across locale variants. Links on domains other than IMDb and bare title IDs without a link SHALL remain invalid.

#### Scenario: Paste of a localized link creates a card
- **WHEN** the visitor submits a localized IMDb title link such as `https://www.imdb.com/it/title/tt21357150/?ref_=ls_t_1` for a movie not yet on the board
- **THEN** a card for that movie is created immediately, exactly as if the canonical `https://www.imdb.com/title/tt21357150/` had been submitted, and no error is shown

#### Scenario: Localized links import from a gist
- **WHEN** a gist text file contains locale-prefixed IMDb title links mixed with canonical ones
- **THEN** every link that names a distinct movie is imported in file order and none is reported as invalid

#### Scenario: Locale variants are duplicates of the same movie
- **WHEN** a movie is already on the board (added via a canonical link) and a localized link for the same movie is submitted
- **THEN** no second card is created and a duplicate message is shown

#### Scenario: Rejection rules are unchanged
- **WHEN** submitted text contains no IMDb title link — a bare `tt` ID, a title link on a non-IMDb domain, or unrelated text
- **THEN** no card is created and an error message is shown
