# movie-details Specification

## Purpose

Provides a details page for any movie identified by an IMDb title id, combining TMDB's rich metadata with IMDb's own title data, so visitors can make the case for a film beyond its card.

## Requirements

### Requirement: Details page never fabricates data
Fields that no source provides SHALL be omitted or shown as placeholder dashes, and the page MUST NOT display invented values.

#### Scenario: Both sources fail
- **WHEN** TMDB and IMDb both fail for a valid id
- **THEN** both sections show their failure states, the IMDb link still renders, and no title, year, score, or overview is invented

### Requirement: Board Details opens in a side panel
Activating Details for a selected board movie SHALL open a right-side Details panel without navigating away from the horizontal board. The selected movie SHALL remain visible and the panel SHALL present Watch, About, and Links views.

#### Scenario: Details opens for selected card
- **WHEN** the visitor activates Details on a selected board card
- **THEN** the board remains mounted, the selected card stays visible, and the panel opens for that movie

#### Scenario: Panel tabs change content
- **WHEN** the visitor changes between Watch, About, and Links
- **THEN** only the panel content changes and the carousel selection remains stable

#### Scenario: Panel closes with Back
- **WHEN** Back or Escape is activated in the panel
- **THEN** the panel closes and focus returns to the originating selected card or Details action

### Requirement: Direct Details routes remain addressable
The existing `/movie/` route and its IMDb or TMDB query forms SHALL remain valid for bookmarks, external links, and direct title access. A direct route SHALL be able to render full details without requiring a mounted board carousel.

#### Scenario: Direct IMDb route remains valid
- **WHEN** a visitor opens a valid `/movie/?id=...` URL
- **THEN** the existing direct Details page renders its available TMDB and IMDb data

#### Scenario: Direct TMDB route remains valid
- **WHEN** a visitor opens a valid `/movie/?tmdb=...` URL with a configured TMDB key
- **THEN** the route resolves and renders the referenced title

### Requirement: Panel preserves board membership behavior
The side panel SHALL show whether the selected title is on the board and SHALL expose the same Add, On board, and Full board states used by direct Details.

#### Scenario: Selected board movie is present
- **WHEN** the selected title is on the board
- **THEN** the panel shows an On board state and does not add a duplicate

#### Scenario: Selected search detail can be added
- **WHEN** Details is shown for a valid title outside the board and the board has a free slot
- **THEN** the panel offers Add to board through the existing add pipeline

### Requirement: Panel reflows the carousel without losing selection
Opening or closing the panel SHALL change the visible-card count by exactly one, SHALL keep every card's size unchanged, and SHALL keep the selected title on screen.

#### Scenario: Details opens on 16:9
- **WHEN** the panel opens in a 16:9 viewport showing three cards
- **THEN** the carousel shows two cards beside the panel, including the selected card, at their unchanged size

#### Scenario: Details opens on ultrawide
- **WHEN** the panel opens in a wide viewport showing N cards
- **THEN** N minus one cards remain visible at their unchanged size and the selected card keeps its insertion position

### Requirement: Full Details live in the selected card side panel
The board SHALL render complete movie or series Details in one side panel with About, Watch, and Links tabs. About SHALL show every available title, year, score, runtime, genre, overview, poster, and top-cast field without navigating to another page.

#### Scenario: A selected movie opens complete Details
- **WHEN** the visitor activates a ready board card
- **THEN** the selected card remains on the board and the panel loads all available TMDB or IMDb fallback fields

#### Scenario: Full TMDB details are unavailable
- **WHEN** TMDB basic identity loads but the full Details request fails
- **THEN** the panel preserves the available basic facts and omits unavailable fields without fabricated values

### Requirement: Details synchronize with card selection
When the panel is open and the selected card changes, the panel SHALL immediately clear the prior content and render the new card's basic identity before asynchronous data loads. Stale responses for the prior card MUST NOT update the panel.

#### Scenario: Click selects another card
- **WHEN** the visitor clicks another card while Details is open
- **THEN** the panel title and loading state immediately change to that card

#### Scenario: D-pad selects another card
- **WHEN** the visitor uses Left or Right on the carousel while Details is open
- **THEN** the panel follows the selected card and focus remains on that card

#### Scenario: A stale response arrives
- **WHEN** Details for the prior card finishes after another card is selected
- **THEN** the stale response is ignored and does not change panel content

### Requirement: Legacy references open the board panel
Valid legacy IMDb and TMDB `/movie/` references SHALL redirect to the board and open the Details panel for that title. The temporary detail context MAY offer Add to board while preserving the current shortlist.

#### Scenario: A legacy IMDb link opens
- **WHEN** a visitor opens `/movie/?id=tt0113277`
- **THEN** the static compatibility page redirects to the board and the panel opens for that IMDb id

#### Scenario: A title is not on the board
- **WHEN** a valid legacy reference names a title absent from a board with free capacity
- **THEN** the panel shows its Details and an Add to board action using the existing board pipeline

#### Scenario: A legacy TMDB title has no IMDb id
- **WHEN** a valid TMDB reference resolves without an IMDb id
- **THEN** the board shows a plain-English error and no card is added

### Requirement: Country initialization is deterministic
The country control SHALL start from a valid saved supported ISO code. If no valid saved code exists, the control SHALL use `CO` regardless of browser language or locale.

#### Scenario: Fresh storage opens in Colombia
- **WHEN** browser languages contain MX, ES, RU, or AR but no valid region is saved
- **THEN** the selected country is CO

#### Scenario: Saved country is valid
- **WHEN** a supported valid country is saved
- **THEN** that country is restored and used for providers

#### Scenario: Saved country is invalid
- **WHEN** a saved country is malformed or unsupported
- **THEN** the country falls back to CO without overwriting unrelated storage

### Requirement: Region failure never opens an empty selector
The country selector SHALL open only when supported region rows exist. A region request failure SHALL keep the selector hidden, show plain-English recovery copy, and expose Retry for regions.

#### Scenario: Region request fails
- **WHEN** supported regions cannot be loaded
- **THEN** no empty strip opens, the selected country remains CO, and Retry reloads regions

#### Scenario: Region retry succeeds
- **WHEN** Retry completes after a region failure
- **THEN** the country list populates and the next open action renders supported ISO rows

### Requirement: Panel data remains honest
The panel MUST NOT invent a title, year, score, overview, cast member, trailer, or provider. If a source is unavailable, the panel SHALL omit the field or show a short honest unavailable state.

#### Scenario: Both metadata sources fail
- **WHEN** TMDB and IMDb cannot provide usable data for a valid board title
- **THEN** the panel shows an honest error state, preserves any existing card facts, and keeps a usable IMDb link

### Requirement: Details body navigation is independent from panel closure
The Details side panel SHALL treat tab selection, body scrolling, action navigation, subview cancellation, and panel closure as separate states. Leaving a body SHALL not close the panel or discard its selected tab.

#### Scenario: Returning from About keeps Details open
- **WHEN** the visitor exits the About body with Back, Escape, Left, or Right
- **THEN** the About tab receives focus
- **AND** the panel remains open

#### Scenario: Returning from Links preserves the tab
- **WHEN** the visitor leaves a Links control
- **THEN** focus returns to the Links tab
- **AND** the Links body remains selected

### Requirement: Panel focus follows the current navigation level
Focus return SHALL use the closest surviving surface in the hierarchy: a country popover returns to the country control, a body returns to its active tab, and a closed panel returns to the latest selected card or its surviving Details action.

#### Scenario: Selector cancellation returns to country
- **WHEN** the visitor cancels the open country selector
- **THEN** focus returns to the country control in the Watch tab

#### Scenario: Body exit returns to tab
- **WHEN** the visitor exits Watch, About, or Links body
- **THEN** focus returns to that tab

#### Scenario: Panel close returns to latest card
- **WHEN** the visitor closes Details from the tab level
- **THEN** focus returns to the latest selected card
- **AND** no removed or hidden element receives focus

### Requirement: Details scroll state remains bounded during navigation
Returning from a body to its tab SHALL preserve the active tab and MAY preserve the body's scroll position until the visitor changes tabs or selects another card. The page behind Details SHALL NOT scroll as a side effect of panel Up or Down navigation.

#### Scenario: Body scroll does not move the board
- **WHEN** Up or Down scrolls a panel body
- **THEN** the board behind the panel does not scroll

#### Scenario: Returning to body starts from the prior location
- **WHEN** the visitor returns from a tab to the same active body
- **THEN** the prior body scroll position may be preserved
- **AND** the panel remains synchronized with the selected card

### Requirement: Details side panel has two tabs
The Details side panel SHALL expose exactly `Watch` and `About`. It SHALL NOT render a Links tab or Links tabpanel.

#### Scenario: Panel opens
- **WHEN** a movie card opens Details
- **THEN** the tablist contains Watch and About only, with one selected tab

### Requirement: About omits duplicated identity and cast
About SHALL NOT repeat the panel title, panel metadata, poster, year, TMDB score, or cast. It SHALL show only available Duration, Genres, Story overview, and an optional trailer action.

#### Scenario: Full details are available
- **WHEN** TMDB provides runtime, genres, overview, and trailer
- **THEN** About renders one Duration chip, genre chips, the overview, and the trailer action without duplicated identity fields

#### Scenario: Detail fields are unavailable
- **WHEN** runtime, genres, overview, and trailer are unavailable
- **THEN** About omits unavailable sections and shows an honest brief state without fabricated values

### Requirement: Panel provides one fixed source action
The panel SHALL expose one fixed external source action outside the tablist. It SHALL link to the TMDB page when a resolved TMDB reference exists and SHALL otherwise link to IMDb.

#### Scenario: TMDB reference exists
- **WHEN** the selected title has a resolved TMDB page
- **THEN** the source action opens that TMDB URL in a new tab

#### Scenario: TMDB reference is unavailable
- **WHEN** only an IMDb identity is available
- **THEN** the source action opens the title's IMDb URL in a new tab

### Requirement: Watch renders country-specific platform chips
Watch SHALL render country selection above separate Streaming and Rent chip groups. Each available provider SHALL be an operable chip-link, and each empty group SHALL render short country-specific copy.

#### Scenario: Both provider groups have entries
- **WHEN** the selected country has Streaming and Rent providers
- **THEN** each provider appears once in its correct chip group

#### Scenario: A group is empty
- **WHEN** one provider category has no entries
- **THEN** the category shows an honest empty state without Retry and without fabricated chips

### Requirement: Details body boundaries never trap focus
The active Details body and its controls SHALL provide deterministic Down and Up exits while preserving the selected tab and open panel. At a lower boundary, Down SHALL move to the fixed source action when available; at an upper boundary, Up SHALL return to the active tab through the body focus level.

#### Scenario: Last body control exits downward
- **WHEN** the final visible Watch or About body control is focused and the visitor presses Down
- **THEN** the fixed source action receives focus
- **AND** the panel remains open with the same active tab

#### Scenario: Static body exits after scrolling
- **WHEN** a scrollable About or Watch body has no later focusable control and the visitor presses Down at its lower scroll boundary
- **THEN** the fixed source action receives focus when visible
- **AND** the board behind Details does not scroll

#### Scenario: Source action returns upward
- **WHEN** the fixed source action is focused and the visitor presses Up
- **THEN** focus returns to the last visible body control, or to the body when no body control exists

#### Scenario: Body exits preserve Details
- **WHEN** the visitor leaves a body or the source action with Up, Left, Right, Escape, or Back
- **THEN** focus returns to the active tab according to the current level
- **AND** the Details panel remains open until Back or Escape is activated from the tab level

### Requirement: Details always occupies a dedicated right-side column
Opening Details in a supported landscape viewport SHALL place the panel in a right-side column and SHALL keep every visible movie card entirely inside the adjacent carousel region.

#### Scenario: Details opens at 16:9 Full HD
- **WHEN** the panel opens at a supported 1920 by 1080 viewport
- **THEN** the panel begins to the right of the carousel, no card overlaps it, and the selected card remains visible

#### Scenario: Details opens at 1800p or 4K
- **WHEN** the panel opens at a supported 2880 by 1800 or 3840 by 2160 viewport
- **THEN** the panel remains in the right column, the carousel uses its valid visible-card count, and no selected or unselected card overlaps the panel

#### Scenario: Details closes
- **WHEN** the panel closes
- **THEN** the workspace returns to its full-width carousel geometry without changing card order

### Requirement: Details reflow preserves selected-card visibility
Opening or closing Details SHALL recalculate the visible-card count and SHALL scroll the selected card into the available carousel area without reordering cards.

#### Scenario: Last selected card remains visible
- **WHEN** the selected card is near the end of the carousel and Details opens
- **THEN** the selected card remains visible beside the panel and retains its insertion index

### Requirement: Details header keeps a fixed layout
The Details header SHALL place the Watch and About tabs and the Close control on one row, with Close at the right edge, and SHALL render the title below that row in exactly two reserved lines that end longer titles with an ellipsis. Switching titles SHALL NOT move the tabs, the Close control, or the body.

#### Scenario: Short and long titles share geometry
- **WHEN** Details switches from "Up" to "Harry Potter and the Philosopher's Stone (Extended)" at the narrowest supported panel width
- **THEN** the tabs, Close control, and body top keep their positions within one pixel

#### Scenario: The full title stays available
- **WHEN** a title is truncated in the header
- **THEN** the panel's accessible name and the first line of About contain the complete title

### Requirement: Portrait Details opens on the card back
In portrait, activating the centered card SHALL flip it to show Details on its back, at the card's own size. Activating a peeking card SHALL only center and select it. The card SHALL flip back through Close, Back, Escape, or scrolling another card to the center, and focus SHALL return to the card. The card back SHALL use the same Details content, states, and navigation as the side panel.

#### Scenario: Tap on the centered card
- **WHEN** the visitor taps the centered card
- **THEN** the card flips and its back shows the Details header, Watch, and About
- **AND** focus moves to the active tab

#### Scenario: Tap on a peeking card
- **WHEN** the visitor taps a card that is not centered
- **THEN** that card snaps to the center and becomes selected without flipping

#### Scenario: Scrolling away flips back
- **WHEN** a card shows its back and the visitor scrolls another card to the center
- **THEN** the first card flips back to its front and the new card is selected

### Requirement: Card back offers Remove from board
The portrait card back SHALL end with a red `Remove from board` action, visually separated from the attribution and source action. Activating it SHALL remove the movie immediately without a confirmation dialog and SHALL move selection and focus to the next card, the previous card, or Add movies.

#### Scenario: Remove from the card back
- **WHEN** the visitor activates Remove from board on the third of five cards
- **THEN** the movie and its votes are removed without a dialog and the next card is centered, selected, and focused
