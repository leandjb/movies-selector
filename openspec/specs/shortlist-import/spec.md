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
The selected-card command rail SHALL provide a visible red `Remove` control with an accessible name identifying the selected movie. Activating it SHALL immediately remove only that movie and its votes without a confirmation dialog, persist the removal, and move focus to the next relevant card or Add movies.

#### Scenario: Remove control deletes only its card
- **WHEN** the visitor activates Remove for the selected card
- **THEN** that card is removed and the other cards and their votes remain unchanged

#### Scenario: Votes are freed
- **WHEN** a movie with allocated votes is removed
- **THEN** its votes are deleted and the remaining vote budget increases accordingly

#### Scenario: Removal persists across reload
- **WHEN** the visitor removes a movie and reloads the page
- **THEN** the movie and its votes remain removed

#### Scenario: Removed movie can be added again
- **WHEN** the visitor submits a valid title for a movie that was previously removed
- **THEN** a new card is created instead of being rejected as a duplicate

#### Scenario: Last removal restores the empty state
- **WHEN** the last card on the board is removed
- **THEN** the board shows its empty state and focus moves to Add movies

#### Scenario: Accessible remove control
- **WHEN** the selected-card command rail renders
- **THEN** Remove names the selected movie and is operable by keyboard and D-pad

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
The page SHALL present global status, the Voters control, and the Show winner control in the sticky top status bar and SHALL present Add movies, selected-card actions, and Clear all in a symmetric sticky bottom command rail. The old hero control column MUST NOT remain. Import interactions SHALL open focused dialogs from the appropriate command control, and the voter count SHALL be adjusted directly in the top bar without a dialog.

#### Scenario: Navbar holds brand, count, pill, and reveal
- **WHEN** the page loads
- **THEN** the top bar shows the brand, board count, Voters control, and Show winner

#### Scenario: Hero column stacks the three controls
- **WHEN** the board renders
- **THEN** the old hero column is absent and the bottom rail shows Add movies, selected-card actions, and Clear all in equal-height zones

#### Scenario: Budget progress is visible
- **WHEN** the visitor activates More voters or Fewer voters in the top bar
- **THEN** the value updates in place, no dialog opens, and focus stays on the activated control

#### Scenario: Clear all sits at the board edge
- **WHEN** the board has movies
- **THEN** Clear all is visible as a red control in the bottom board zone

#### Scenario: Add opens as a dialog
- **WHEN** the visitor activates Add movies
- **THEN** the Add dialog opens with title search, Gist import, and direct-link entry choices

#### Scenario: Vote progress remains visible while the dialog is closed
- **WHEN** votes are allocated or returned
- **THEN** the top vote-status control updates its allocated and remaining count immediately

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

### Requirement: Clear all erases the board immediately
The visible red Clear all control SHALL open the Erase everything confirmation dialog with initial focus on Cancel. Confirming SHALL remove every movie and allocated vote. Canceling or closing SHALL leave the board unchanged. The application SHALL announce the result and move focus to Add movies when the board becomes empty.

#### Scenario: Clear all erases everything
- **WHEN** the visitor activates Clear all and confirms Erase
- **THEN** all cards and allocated votes are removed, persistence is cleared, and the empty state is shown

#### Scenario: Clear all restores valid focus
- **WHEN** a confirmed Clear all empties the board
- **THEN** focus moves to Add movies rather than remaining on a removed action

#### Scenario: Clear all is inert on an empty board
- **WHEN** the board has no movies
- **THEN** Clear all is disabled and cannot mutate storage

#### Scenario: Clear all asks before erasing
- **WHEN** the visitor activates Clear all on a board with movies
- **THEN** the Erase everything dialog opens with focus on Cancel and nothing is removed yet

#### Scenario: Canceling keeps the board
- **WHEN** the visitor activates Cancel, Close, Escape, or Back in the Erase everything dialog
- **THEN** the dialog closes, every card and vote remains, and focus returns to Clear all

### Requirement: Import inputs are bounded
Direct-link and Gist reference inputs SHALL be rejected before parsing when they exceed the configured character limit. Gist text SHALL be rejected before line parsing when it exceeds 64 KiB, and a single submission SHALL process no more than the configured number of title references.

#### Scenario: Direct link input exceeds the limit
- **WHEN** a visitor submits more than 2,048 characters in the direct-link input
- **THEN** no reference parser or network request runs and the board remains unchanged

#### Scenario: Gist file exceeds the limit
- **WHEN** a selected Gist text file is larger than 64 KiB
- **THEN** no links from that file are imported and an explicit size error is shown

#### Scenario: Excess references are bounded
- **WHEN** accepted text contains more references than the configured parsing cap
- **THEN** only the bounded extraction work is performed and skipped excess is reported without creating unbounded work

### Requirement: Gist discovery is paginated and bounded
The username Gist list SHALL render at most 20 rows per page and SHALL cache no more than the configured summary ceiling. The application MUST NOT create one DOM row for every remote result returned in a large response.

#### Scenario: More than one Gist page exists
- **WHEN** a valid username has more importable Gists than one page limit
- **THEN** only 20 rows are rendered and D-pad or keyboard navigation can reach the next page

#### Scenario: Remote list is oversized
- **WHEN** the remote Gist list exceeds the cache summary ceiling
- **THEN** excess summaries remain unmaterialized and the list reports bounded pagination

### Requirement: Stored shortlist state is bounded before restoration
Board restoration SHALL validate IDs and field types, cap restored entries to nine, and cap string lengths before saving, hydrating, or rendering restored movies.

#### Scenario: Stored board is oversized
- **WHEN** local storage contains more than nine board entries
- **THEN** only the first nine valid entries are restored and no hydration request is queued for excess entries

#### Scenario: Stored strings are oversized
- **WHEN** a stored title or poster URL exceeds the configured string limit
- **THEN** the invalid field is dropped while the otherwise valid card remains safely restorable

### Requirement: Add dialog supports title search
The Add movies dialog SHALL offer Search a movie or series as its first path, followed by Gist import and direct-link entry. Selecting Search MUST open a focused query screen and SHALL NOT change existing board or vote state until a result is resolved and added.

#### Scenario: Search is the first Add option
- **WHEN** the visitor opens Add movies
- **THEN** title search is the first full-row D-pad and keyboard target

#### Scenario: Search is canceled
- **WHEN** the visitor closes Search or returns from results without selecting a title
- **THEN** the board, stored cards, and vote state remain unchanged

### Requirement: Search additions use existing board rules
A title selected through search SHALL use the same duplicate detection, insertion order, nine-card cap, metadata hydration, loading state, and import summary behavior as direct IMDb/TMDB links.

#### Scenario: Search adds a free-slot title
- **WHEN** the visitor selects a valid unique result on a board below nine cards
- **THEN** one card is added in insertion order and normal hydration begins

#### Scenario: Search cannot exceed the board cap
- **WHEN** the board already has nine movies and a search result is selected
- **THEN** no card is added and the existing board-full outcome is shown

#### Scenario: Search duplicate is reported
- **WHEN** the selected result resolves to an existing IMDb identity
- **THEN** a duplicate outcome is shown and the existing card remains unchanged

### Requirement: Search result failures preserve a useful focus
After a selected result cannot be added, the dialog SHALL keep focus within the search screen and SHALL return focus to the selected result after controls are re-enabled. The board and persisted shortlist SHALL remain unchanged for that failure.

#### Scenario: A result cannot be added
- **WHEN** the selected result has no addable IMDb identity, is duplicated, is blocked by a full board, is keyless, or fails to resolve
- **THEN** a plain-English status is announced and focus returns to that result

#### Scenario: Network resolution times out
- **WHEN** result identity resolution reaches its bounded timeout
- **THEN** the error is announced, the result is usable again, and focus remains in the result list

### Requirement: Result-list boundaries lead to Back
The title-search list SHALL connect its lower boundary to the visible Back action. Down from the last result SHALL focus Back, and Up from Back SHALL focus the last result.

#### Scenario: Six results reach Back
- **WHEN** six results are visible and the visitor presses Down from the sixth
- **THEN** focus moves to Back

#### Scenario: Eight results reach Back
- **WHEN** the maximum eight results are visible and the visitor presses Down from the eighth
- **THEN** focus moves to Back

### Requirement: Search keeps the bounded result model
Title search SHALL accept 2 through 60 characters, return at most eight valid candidates, and SHALL NOT paginate or create DOM rows beyond the bounded result set.

#### Scenario: Search results reach the cap
- **WHEN** TMDB returns more than eight valid candidates
- **THEN** the UI renders eight candidates and no unbounded continuation list

#### Scenario: Search is keyless
- **WHEN** no valid TMDB key is configured
- **THEN** no search request is sent, a plain-English unavailable state is shown, and other Add methods remain reachable

### Requirement: Search errors use plain English
Search, empty, duplicate, no-identity, full-board, and keyless messages SHALL explain the problem in short English and name a useful next step without exposing internal identifier or request terminology.

#### Scenario: A title lacks an addable identity
- **WHEN** a selected title cannot produce an addable identity
- **THEN** the status says the title cannot be added and asks the visitor to choose another result

#### Scenario: Search finds nothing
- **WHEN** a valid query returns no candidates
- **THEN** the status asks the visitor to try another name

### Requirement: A genuine first visit starts with the prequel trilogy
When both the board key and the seed marker are absent, the site SHALL create three loading cards in this order: Episode I `tt0120915`, Episode II `tt0121765`, and Episode III `tt0121766`. The cards SHALL render before metadata finishes.

#### Scenario: Fresh visitor sees three cards
- **WHEN** the board key and seed marker do not exist
- **THEN** exactly three cards render in episode order and each begins hydration

#### Scenario: A valid existing board is restored
- **WHEN** the board key exists with compatible movies
- **THEN** the site restores that board and does not insert seed cards

### Requirement: The seed runs only once
The site SHALL persist a bounded seed marker before seed hydration starts. A present board key, marker, malformed stored board, removed seed card, or explicitly cleared board SHALL prevent reseeding.

#### Scenario: Clear all survives reload
- **WHEN** the visitor clears all three seed cards and reloads
- **THEN** the board remains empty because the seed marker survives

#### Scenario: The last card is removed
- **WHEN** the visitor removes the final card from a seeded board and reloads
- **THEN** the board remains empty and no seed request starts

#### Scenario: Stored board is malformed
- **WHEN** a board key exists but normalizes to no usable cards
- **THEN** the site does not treat the storage as a first visit and does not reseed

### Requirement: Seed failures remain honest and independent
Each seed card SHALL hydrate independently through TMDB and IMDb fallback. A failed source MUST affect only its card, and no title, year, score, poster, or provider SHALL be fabricated.

#### Scenario: One seed card falls back to IMDb
- **WHEN** TMDB fails for Episode II but IMDb responds
- **THEN** Episode II becomes ready from IMDb while the other cards continue independently

#### Scenario: One seed card fails completely
- **WHEN** neither source provides usable data for one seed card
- **THEN** that card enters the honest error state and the other cards remain usable

### Requirement: Explicitly cleared board state
When the board has no movies after a visitor has removed or cleared them, the page SHALL show an inviting empty state that directs the visitor to paste a link or import a gist. The show-winner control SHALL be disabled while the board is empty.

#### Scenario: Cleared board shows the empty state
- **WHEN** the board contains no movies after an explicit Clear all or last-card removal
- **THEN** the page shows the empty state and the show-winner control is disabled

### Requirement: Add action reflects board capacity
The board-level `Add movies` action SHALL be enabled while fewer than nine cards exist and SHALL be disabled at exactly nine cards. The action SHALL keep the same position and dimensions while its state changes.

#### Scenario: Free capacity keeps Add enabled
- **WHEN** the board contains zero through eight cards
- **THEN** `Add movies` is enabled and can open the Add dialog

#### Scenario: Nine cards disable Add
- **WHEN** the ninth card is successfully added
- **THEN** `Add movies` becomes disabled
- **AND** pointer, keyboard, or D-pad activation cannot open the Add dialog

#### Scenario: Removing a card restores Add
- **WHEN** a ninth-card board returns to eight cards
- **THEN** `Add movies` becomes enabled without a reload

### Requirement: Add dialog presents search and advanced imports
The Add movies dialog SHALL present `Search by title` and `Advanced imports` as its only first-level choices. Existing accepted inputs and import limits SHALL remain unchanged.

#### Scenario: Add dialog opens at its main level
- **WHEN** the visitor activates `Add movies`
- **THEN** the dialog shows Search by title and Advanced imports
- **AND** link, username, and Gist fields are not shown until Advanced imports is activated

#### Scenario: Search remains a direct path
- **WHEN** the visitor chooses Search by title
- **THEN** the existing title-search form opens
- **AND** selecting a result uses the existing board add pipeline

### Requirement: Advanced imports expose three bounded routes
Advanced imports SHALL show separate entry points for an IMDb/TMDB link, a GitHub username, and a Gist URL or ID. Each route SHALL use the existing validation, request limits, duplicate detection, board capacity, and import summary behavior.

#### Scenario: Direct link route
- **WHEN** the visitor chooses the IMDb/TMDB link route
- **THEN** a single-link form appears
- **AND** submitting a valid unique title adds it through the current add pipeline

#### Scenario: GitHub username route
- **WHEN** the visitor submits a GitHub username
- **THEN** an importable Gist picklist appears
- **AND** choosing a Gist imports it through the existing bounded pipeline

#### Scenario: Gist reference route
- **WHEN** the visitor submits a Gist URL or ID
- **THEN** that Gist is loaded and reviewed before its titles are imported
- **AND** invalid, duplicate, and over-capacity references use existing summaries

### Requirement: Dialog Back preserves the flow hierarchy
Back SHALL move from a subflow to Advanced imports and from Advanced imports to the Add dialog's main level. Closing at any level SHALL leave the board unchanged unless an action has already completed.

#### Scenario: Back exits one level
- **WHEN** the visitor activates Back in a link, username, Gist, or search subflow
- **THEN** the prior dialog level appears
- **AND** the board remains unchanged

#### Scenario: Close cancels an unfinished subflow
- **WHEN** the visitor closes Add movies before an import completes
- **THEN** the open work is canceled or invalidated
- **AND** focus returns to the Add movies trigger

### Requirement: Add subroutes have no visible Back controls
Add main, Search, Advanced, link, username, and Gist screens SHALL NOT render visible Back buttons. Pointer and touch users SHALL use the top-right Close action to leave the dialog, then reopen it to choose another route.

#### Scenario: A subroute opens
- **WHEN** any Add route opens
- **THEN** no visible `Back` button is present in that route

### Requirement: D-pad Back preserves the Add hierarchy
The Add dialog SHALL still handle the `Back` key or remote event. Back SHALL return to the prior screen when a hierarchy exists, cancel the obsolete screen work, and restore focus to the control that opened it.

#### Scenario: Back leaves a direct-link route
- **WHEN** a keyboard or D-pad visitor presses Back from a direct-link route
- **THEN** the Advanced route becomes active and focus returns to the link route choice

#### Scenario: Back leaves the main level
- **WHEN** Back is activated from the main Add level
- **THEN** the dialog closes and focus returns to Add movies

### Requirement: Critical Add routes have end-to-end browser coverage
Title search, direct link, GitHub username, and Gist URL or ID SHALL each be proven in the Dockerized Playwright environment for activation, completion, failure, cancellation, and focus return.

#### Scenario: Every route is exercised
- **WHEN** the browser suite runs
- **THEN** each Add route completes at least one successful or recoverable flow without pointer input

### Requirement: Add choice lists are spatially navigable
The Add dialog's visible main and Advanced choice lists SHALL support Up and Down focus movement without changing focus out of the dialog. Enter SHALL activate only the focused choice, and arrow keys SHALL not wrap past the first or last visible choice.

#### Scenario: Main choices move with D-pad
- **WHEN** a visitor opens Add movies and presses Down from Search by title
- **THEN** Advanced imports receives focus without activating it
- **AND** pressing Enter then opens the Advanced route list

#### Scenario: Main choice boundaries do not wrap
- **WHEN** the first or last main choice is focused and the visitor presses beyond that edge
- **THEN** focus remains on that boundary choice

#### Scenario: Advanced routes move in visual order
- **WHEN** the Advanced route list is visible and the visitor presses Down or Up
- **THEN** focus moves between direct link, GitHub username, and Gist reference choices in rendered order
- **AND** Enter activates only the focused route
