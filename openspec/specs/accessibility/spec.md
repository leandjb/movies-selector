# accessibility Specification

## Purpose

Defines the site's WCAG 2.2 AA conformance contract and how it is proven automatically on every change, including contrast over gradient and glass backgrounds that rule-based auditors cannot compute.

## Requirements

### Requirement: Pages pass an axe-core audit
Every page state in the audit matrix (empty board, populated board, board with loading and failed cards, open winner modal, open clear-all modal, visible toast, details page loaded, details page failed) MUST produce zero axe-core violations for the WCAG 2.0, 2.1, and 2.2 A and AA rule tags, in a real browser, at a desktop and a mobile viewport.

#### Scenario: Audit matrix is clean
- **WHEN** the automated accessibility suite audits every state in the matrix at both viewports
- **THEN** axe-core reports zero violations for every state

### Requirement: Contrast is proven over gradient and glass backgrounds
For every text element that axe-core reports as incomplete for color contrast, the suite MUST measure the contrast against the rendered background pixels behind the element and MUST fail when the measured contrast is below 4.5:1 for normal text or 3:1 for large text. Non-text UI component boundaries and focus indicators MUST meet 3:1.

#### Scenario: Incomplete contrast is measured
- **WHEN** axe-core marks a text node's contrast as incomplete because of a gradient or backdrop filter
- **THEN** the suite samples the rendered background behind that node and asserts the AA threshold

#### Scenario: Low contrast fails the suite
- **WHEN** a text element over a glass pane renders below its AA threshold
- **THEN** the accessibility suite fails and names the element and its measured ratio

### Requirement: Design tokens meet contrast at the extremes
Every text color token SHALL reach at least 4.5:1, and every accent fill paired with its ink at least 4.5:1, when composited over the lightest and the darkest gradient stops through the minimum pane tint.

#### Scenario: Token pairs pass at both gradient extremes
- **WHEN** the unit suite composites each text token over the top and bottom gradient stops through the minimum pane tint
- **THEN** every computed ratio meets its threshold

### Requirement: Every interactive control is keyboard operable
Every interactive control SHALL be reachable and operable by keyboard alone, with a visible focus indicator. Modals SHALL trap focus while open, close on Escape, and return focus to their trigger.

#### Scenario: Keyboard-only voting and reveal
- **WHEN** the voting and reveal flow is driven with keyboard events only
- **THEN** votes are allocated, the winner modal opens, Escape closes it, and focus returns to the reveal control

### Requirement: User motion and transparency preferences are honored
When the user prefers reduced motion, entrance and celebration animations SHALL be disabled. When the user prefers reduced transparency, panes SHALL use the opaque fallback fill.

#### Scenario: Reduced motion disables animation
- **WHEN** the page renders with `prefers-reduced-motion: reduce`
- **THEN** cards, toasts, and the winner celebration have no running animations

#### Scenario: Reduced transparency uses opaque panes
- **WHEN** the page renders with `prefers-reduced-transparency: reduce`
- **THEN** every pane has an opaque background and no backdrop filter

### Requirement: Landscape shell is operable without a pointer
Every board action SHALL be reachable and operable with D-pad-equivalent arrow keys, Enter, Escape, and keyboard Tab without hover, drag, click-only menus, or right-click context actions.

#### Scenario: Entire board flow works without a pointer
- **WHEN** a visitor selects cards, votes, opens Details, closes Details, adds movies, and removes a card using only keyboard events
- **THEN** every action completes and focus remains visible at each step

#### Scenario: Empty state remains reachable
- **WHEN** the board is empty
- **THEN** Add movies receives a valid focus path and the disabled board actions are skipped

### Requirement: D-pad focus order matches visual geometry
Spatial navigation SHALL follow the rendered row and zone order. Left and Right SHALL move horizontally within a rail, Up and Down SHALL move between the top bar, carousel, details panel, and bottom rail, and no off-screen node SHALL receive focus.

#### Scenario: Bottom rail follows visual order
- **WHEN** focus is on the left side of the bottom rail and Right is activated
- **THEN** focus advances to the next visible action in visual order

#### Scenario: Details focus stays in visible content
- **WHEN** the Details panel is open
- **THEN** keyboard focus does not land on a carousel item hidden by the panel unless the panel is closed

### Requirement: Red destructive controls remain accessible
Remove and Clear all SHALL communicate destructive meaning through text, accessible name, and color without relying on red alone. Their normal, hover-equivalent, pressed, disabled, and focused states SHALL meet contrast requirements.

#### Scenario: Destructive control is not color-only
- **WHEN** a screen reader or monochrome display presents Remove
- **THEN** the full accessible name and visible label identify the destructive action without color

#### Scenario: Destructive focus contrast passes
- **WHEN** Remove or Clear all is focused over glass and the SVG ground pattern
- **THEN** text, border, and focus outline meet AA contrast thresholds

### Requirement: Short landscape viewports provide an actionable upright instruction
Landscape viewports at most 500px tall SHALL show a legible instruction reading "Turn your phone upright to use the board." with a geometric upright-device shape and no emoji. Board actions SHALL be withheld until a supported orientation returns, and votes, selection, and an open card back SHALL be preserved.

#### Scenario: Phone is turned sideways
- **WHEN** an 844x390 viewport renders the page
- **THEN** the upright instruction is visible and no board action is reachable by pointer, touch, keyboard, or D-pad

#### Scenario: Phone returns upright
- **WHEN** the same session returns to 390x844 after showing the instruction
- **THEN** the feed shows the same selection, votes, and card face as before rotation

### Requirement: Details panel has a complete focus lifecycle
Opening the side panel SHALL move focus to its first meaningful tab or control, closing it SHALL return focus to the selected card or originating Details control, and selecting a different card while the panel is closed SHALL not leave stale focus.

#### Scenario: Panel opens from D-pad
- **WHEN** Enter is activated on the selected card
- **THEN** the panel opens and focus enters the selected Watch/About/Links tab

#### Scenario: Panel closes with Back
- **WHEN** Back or Escape is activated in the panel
- **THEN** the panel closes and focus returns to a still-visible board target

### Requirement: Country selector is keyboard and D-pad operable
The country selector SHALL use a visible custom listbox, not a native select, with deterministic Up/Down selection that wraps at both ends, Enter apply, Escape/Back cancel, and letter-based search on physical keyboards.

#### Scenario: Country list navigation
- **WHEN** the selector is open and Down is activated
- **THEN** focus advances to the next supported country and the visible option is announced

#### Scenario: Country selection cancel
- **WHEN** the selector is closed without Enter
- **THEN** the previous region and provider results remain unchanged

#### Scenario: D-pad reaches the ends of the list
- **WHEN** Colombia is active and the visitor presses Up repeatedly
- **THEN** focus reaches Albania, then wraps to Zimbabwe and continues to Zambia
- **AND** Enter applies Zambia

#### Scenario: Letter search reaches Argentina
- **WHEN** a physical keyboard user types `a` then `r`
- **THEN** focus moves to Argentina

### Requirement: Provider chips expose text and focus
Streaming and rent providers SHALL be text-labeled focusable controls or informative list items with visible focus where actionable. Provider meaning SHALL not depend on a logo, background image, color, or hover tooltip.

#### Scenario: Provider without logo is usable
- **WHEN** a provider result has no logo image
- **THEN** the provider's text label and category remain visible and accessible

#### Scenario: Provider row focus is visible
- **WHEN** a D-pad or keyboard user focuses a provider chip
- **THEN** the shared focus outline remains visible over the glass pane

### Requirement: Details states are announced
Country, providers, loading, no-results, error, and retry states SHALL be announced through an accessible live region without moving focus unexpectedly.

#### Scenario: Provider loading is announced
- **WHEN** the selected country or title changes
- **THEN** an availability loading status is announced

#### Scenario: Provider error preserves focus
- **WHEN** provider loading fails
- **THEN** the failure is announced and focus remains on the country selector or Retry control

### Requirement: Search dialog is keyboard and D-pad operable
The Add dialog search path SHALL be fully operable through keyboard and D-pad events, with the input, Search action, result rows, Back action, and Add outcome each reachable in deterministic order.

#### Scenario: Search flow uses arrow navigation
- **WHEN** a visitor completes title entry, receives results, moves Down, and activates Enter
- **THEN** the focused result is added through the existing board pipeline

#### Scenario: Search text owns arrow keys
- **WHEN** the title input is active
- **THEN** spatial navigation is suspended so arrow keys do not select a carousel card behind the dialog

### Requirement: Search state is announced
Loading, result count, empty, failure, duplicate, and successful-add states SHALL be exposed in an accessible live status without forcing focus away from the current control.

#### Scenario: Loading state is announced
- **WHEN** a search starts
- **THEN** an assistive-technology status announces that search is in progress

#### Scenario: Result count is announced
- **WHEN** search completes
- **THEN** the number of bounded results is announced and the first result becomes reachable

### Requirement: Search failure preserves focus
Search and identity-resolution errors SHALL leave focus on a useful control within the dialog and SHALL restore focus to the Add trigger after the dialog closes.

#### Scenario: Search request fails
- **WHEN** TMDB returns an error
- **THEN** focus remains on the Search or Retry control and the board is unchanged

#### Scenario: Dialog returns after add
- **WHEN** a result is added and the dialog closes
- **THEN** focus returns to the newly selected card or the Add trigger according to the documented result state

### Requirement: Panel scroll is keyboard and D-pad operable
The active panel body SHALL be a named focusable scroll region. Left and Right SHALL control tabs, Down SHALL enter the active body, Up and Down SHALL scroll static content or move through controls, and Escape or Back SHALL leave the current subview before closing the panel.

#### Scenario: About content scrolls
- **WHEN** the About tab has content taller than the fixed panel body and the visitor activates Down
- **THEN** the content scrolls within the panel without scrolling the board behind it

#### Scenario: Tab navigation remains available
- **WHEN** the visitor uses Left or Right from a Details tab
- **THEN** the active tab changes, its panel body resets to the top, and focus remains visible

### Requirement: Panel focus follows the latest selected card
Opening the panel SHALL move focus into it. Selecting another card while open SHALL keep focus on the new card. Closing SHALL return focus to that latest selected card or its surviving Details action.

#### Scenario: Card changes while panel is open
- **WHEN** card B is selected after the panel was opened from card A
- **THEN** focus remains on B and closing returns focus to B

#### Scenario: The selected card is removed
- **WHEN** the selected card is removed while its panel is open
- **THEN** focus and panel context move to a neighboring card or the panel closes when the board is empty

### Requirement: Country selection restores focus
Applying or canceling a country choice SHALL return focus to the country control. A hidden empty selector MUST NOT retain the active focus element.

#### Scenario: Country selection is canceled
- **WHEN** the visitor presses Escape or Back in the open selector
- **THEN** the prior country remains selected and focus returns to the country control

#### Scenario: Region loading fails
- **WHEN** region loading fails before a selector opens
- **THEN** focus remains on the country control or Retry and no hidden list item receives focus

### Requirement: Close placement is consistent
The Details panel, Add dialog, budget dialog, and winner dialog SHALL expose the same top-right Close action. Close SHALL cancel the surface, return focus, and use a plain English accessible name.

#### Scenario: Details closes
- **WHEN** the visitor activates Close in Details
- **THEN** the panel closes and focus returns to the latest selected card

### Requirement: Search loading never drops focus to the page
Starting or finishing title search SHALL leave focus on a visible control inside the Add dialog. Temporary disabling MUST NOT make the page body the active element.

#### Scenario: Search is loading
- **WHEN** the Search action starts a request
- **THEN** focus remains on the Search control, input, or a visible loading-safe control inside the dialog

#### Scenario: Search fails before results
- **WHEN** a request fails before any result renders
- **THEN** focus returns to Search or Retry and the error is announced

### Requirement: Search focus exits are deterministic
Escape or Back from a result SHALL return to search editing, activating Back SHALL return to Add methods, and closing Add SHALL restore focus to the Add trigger.

#### Scenario: Escape from a result
- **WHEN** the visitor presses Escape or Back on a result
- **THEN** result rows close, the input regains focus, and the query remains editable

#### Scenario: Back from the last result
- **WHEN** the visitor moves Down from the final result and activates Back
- **THEN** the Add method list opens with predictable focus

### Requirement: Result count and focus boundaries are announced
The live region SHALL announce loading, count, empty, failure, selection recovery, and successful add outcomes without moving focus unexpectedly.

#### Scenario: Results finish loading
- **WHEN** between one and eight results render
- **THEN** the status announces the count and the first result becomes reachable with keyboard and D-pad

### Requirement: Seed loading remains keyboard and D-pad operable
The seeded cards SHALL enter the normal carousel focus model in loading, ready, and failed states. Loading or failed metadata MUST NOT move focus or create inaccessible duplicate controls.

#### Scenario: The first visit renders
- **WHEN** three loading seed cards render
- **THEN** the selected card is focusable with a visible focus indicator and can enter Details

#### Scenario: Seed hydration finishes
- **WHEN** a selected seed card changes from loading to ready
- **THEN** focus remains on that card and its Details, vote, remove, and clear interactions remain reachable

### Requirement: Seeded empty and failed states are announced honestly
The first-visit and hydration states SHALL be exposed in English without claiming that data or providers exist before a source returns them.

#### Scenario: Seed metadata is still loading
- **WHEN** the first card is loading
- **THEN** its status announces loading without invented title, poster, score, or availability

#### Scenario: A seed card fails
- **WHEN** both sources fail for a seed card
- **THEN** its error state is announced and remains keyboard reachable

### Requirement: Vote readiness remains accessible in both states
The passive remaining-votes state SHALL be announced through a live status region, and the completed state SHALL expose a keyboard- and D-pad-operable button. Focusing a vote control MUST remain stable when readiness changes.

#### Scenario: The last vote is allocated by keyboard
- **WHEN** a keyboard user assigns the last vote
- **THEN** focus remains on a valid vote control and a live message announces that `Show winner` is ready

#### Scenario: Winner becomes reachable
- **WHEN** readiness is complete
- **THEN** keyboard and D-pad navigation can reach and activate the winner button with a visible focus indicator

### Requirement: Readiness state preserves contrast
The incomplete and complete states SHALL meet WCAG 2.2 AA contrast over the rendered glass background. The incomplete state MUST NOT use low opacity to create the subdued treatment.

#### Scenario: Incomplete state contrast is measured
- **WHEN** pixel-sampled contrast checks inspect the remaining-votes state
- **THEN** normal text and non-text boundaries meet the applicable AA threshold

#### Scenario: Complete state contrast is measured
- **WHEN** the gold winner action and focus outline render
- **THEN** text and the focus indicator meet the applicable AA threshold

### Requirement: Compact rail controls preserve an accessible focus path
Icon-only controls SHALL retain English accessible names, tooltips, native disabled state, and visible focus. Keyboard and D-pad navigation SHALL follow the same control order as the icon-plus-label layout.

#### Scenario: Compact top and bottom rails are keyboard operable
- **WHEN** the board renders in Mobile landscape with icon-only controls
- **THEN** Tab and D-pad navigation reach every enabled control in the same logical order as PC
- **AND** the focused control has a visible indicator

#### Scenario: Disabled full-board Add is skipped safely
- **WHEN** the board contains nine cards
- **THEN** the disabled `Add movies` control is not activated or announced as available
- **AND** navigation moves to the next enabled command

### Requirement: Sticky rails and footer remain accessible at supported viewports
The one-row rail and footer composition SHALL be proven in real-browser automation for PC, TV ultrawide, and Mobile landscape. The document SHALL NOT overflow horizontally, and controls MUST remain fully contained in their rail regions.

#### Scenario: Supported landscape matrix has no overflow
- **WHEN** each supported landscape viewport opens the board
- **THEN** top bar, bottom bar, and footer fit without document-level horizontal overflow
- **AND** no focused control is clipped outside its region

#### Scenario: Footer stays below the bottom rail
- **WHEN** the board reaches its lower boundary
- **THEN** the footer occupies a single row below the bottom rail
- **AND** it does not overlap an interactive control

### Requirement: Responsive shell states meet contrast requirements
Primary yellow, disabled, muted footer, compact icon-only, and readiness states SHALL meet the WCAG 2.2 AA contrast contract over rendered glass and opaque fallback surfaces.

#### Scenario: Responsive shell contrast is measured
- **WHEN** pixel-sampled contrast tests inspect each responsive shell state
- **THEN** normal text and focus/non-text boundaries meet their applicable AA thresholds

#### Scenario: Reduced transparency keeps the compact shell legible
- **WHEN** reduced transparency is active
- **THEN** rails, controls, card crop, panel, and footer use opaque or text-safe surfaces without contrast regressions

### Requirement: Add dialog hierarchy is keyboard and D-pad operable
Every first-level choice, advanced route, form, result, and Back action SHALL be reachable with keyboard and D-pad equivalents. Up and Down SHALL move within the active visible choice list, Enter SHALL activate, Escape SHALL close the dialog, and Back SHALL return one level.

#### Scenario: Main choices use spatial navigation
- **WHEN** a keyboard or D-pad user opens Add movies
- **THEN** Up and Down or Tab move between Search by title and Advanced imports
- **AND** Enter opens the focused branch with visible focus

#### Scenario: Advanced choices use spatial navigation
- **WHEN** the Advanced route list is visible
- **THEN** Up and Down move among direct link, GitHub username, and Gist reference choices in visual order
- **AND** Enter opens only the focused route

#### Scenario: Advanced Back returns one level
- **WHEN** the visitor activates Back inside an advanced route
- **THEN** focus returns to Advanced imports on the prior level
- **AND** the dialog remains open

#### Scenario: Close restores the trigger
- **WHEN** the visitor closes Add movies from any level
- **THEN** the dialog closes
- **AND** focus returns to `#add-movies`

### Requirement: Details scroll boundaries expose a focus exit
From a focused Details tab body, directional keys SHALL scroll or traverse controls while the body has work to do, then SHALL move to an adjacent focusable surface instead of consuming keys at a boundary. Focus SHALL stay visible, and the panel SHALL remain open until Back or Escape is activated at the tab level.

#### Scenario: Down leaves a lower boundary
- **WHEN** focus is on the last body control or the body is scrolled to its lower edge
- **THEN** Down moves focus to the visible source action

#### Scenario: Up leaves an upper boundary
- **WHEN** focus is on the body at its top edge or on the first body control
- **THEN** repeated Up movement ascends to the active tab

#### Scenario: Enter on a tab keeps an exit path
- **WHEN** the visitor enters Watch or About with Enter and moves into its scrollable body
- **THEN** the active body retains arrow, Back, and Escape paths to the tab
- **AND** no document-level handler closes Details during the same internal event

### Requirement: Add dialog reports bounded async states honestly
Search, username discovery, and direct Gist loading SHALL expose loading, empty, failure, duplicate, full-board, and successful-result states through accessible status text without losing the active focus location.

#### Scenario: Async loading is announced
- **WHEN** search or import work starts
- **THEN** a polite live region announces the loading state
- **AND** the focused input or action remains stable

#### Scenario: Empty or failed state is reachable
- **WHEN** an advanced flow returns no importable items or fails
- **THEN** the visitor receives a plain-English status and a visible recovery action
- **AND** the focus path can return to the prior level

### Requirement: Add result areas remain internally bounded
Search results and Gist picklists SHALL scroll inside the dialog rather than moving header, Close, or Back outside the viewport. Focused results SHALL remain visible and reachable.

#### Scenario: Long result list scrolls inside dialog
- **WHEN** a search or username flow renders more results than fit
- **THEN** only the result region scrolls
- **AND** Close and the relevant Back action remain visible

#### Scenario: Focused result remains visible
- **WHEN** D-pad navigation reaches a result near a scroll boundary
- **THEN** the result is scrolled into view
- **AND** its focus indicator remains visible

### Requirement: Country selection supports equivalent input methods
Opening, navigating, confirming, and canceling the country popover SHALL be equivalent by pointer, touch, keyboard, and D-pad. Every option SHALL have a visible focus state and a name that includes country name and ISO code.

#### Scenario: Pointer and keyboard select the same country
- **WHEN** separate tests select Spain by click and by Enter
- **THEN** both paths update the same country text and provider state
- **AND** both close the popover

#### Scenario: D-pad confirms Russia
- **WHEN** a D-pad user moves to Russia and confirms it
- **THEN** focus returns to `#country-control`
- **AND** the control displays `Russia (RU)`

### Requirement: Country and provider state is announced without moving focus
Country confirmation, provider loading, populated results, empty categories, and provider failure SHALL be announced through polite status text. These updates MUST NOT move focus away from the country control or current provider unless the visitor initiates navigation.

#### Scenario: Country change announces loading
- **WHEN** a country is confirmed
- **THEN** a live region announces the loading state
- **AND** focus remains on the country control

#### Scenario: Failure keeps focus stable
- **WHEN** provider loading fails
- **THEN** the error and Retry action are announced
- **AND** focus remains on the country control or current action

### Requirement: A country popover cannot retain hidden focus
Canceling or applying a country SHALL hide the popover and SHALL move focus to the visible country control. Hidden option rows MUST NOT remain tabbable or receive D-pad commands.

#### Scenario: Cancel restores visible focus
- **WHEN** Back or Escape closes the country popover
- **THEN** no hidden option retains focus
- **AND** focus returns to the visible control

#### Scenario: Apply restores visible focus
- **WHEN** Enter, click, or touch confirms a country
- **THEN** the selected option is removed from the focus path
- **AND** the country control receives focus

### Requirement: Details focus has explicit navigation levels
Details SHALL use three focus levels: tabs, the active tab body, and controls inside that body. Every level SHALL expose at least one D-pad path to the prior level without requiring pointer input.

#### Scenario: Down enters the active body
- **WHEN** focus is on a Details tab and the visitor presses Down
- **THEN** focus enters the active tab body
- **AND** the body has a visible focus indicator

#### Scenario: Up at the top exits static scroll
- **WHEN** the focused body is at scroll position zero and the visitor presses Up
- **THEN** focus returns to the active tab
- **AND** the Details panel remains open

#### Scenario: Left or Right exits the body
- **WHEN** focus is in the active body and the visitor presses Left or Right
- **THEN** focus returns to the active tab without closing Details
- **AND** a subsequent Left or Right command changes tabs normally

### Requirement: Back and Escape ascend one Details level
Back or Escape from a body control or the body SHALL return focus to the active tab. Back or Escape from the active tab SHALL close Details and restore focus to the latest selected card. An open country popover SHALL retain highest cancellation priority.

#### Scenario: First Back leaves the body
- **WHEN** focus is inside a scrollable body and the visitor presses Back
- **THEN** the body remains open
- **AND** focus moves to the active tab

#### Scenario: Second Back closes Details
- **WHEN** focus is on the active tab and the visitor presses Back again
- **THEN** Details closes
- **AND** focus returns to the latest selected movie card

#### Scenario: Country popover receives the first Back
- **WHEN** the country popover is open and the visitor presses Back
- **THEN** only the popover closes
- **AND** focus returns to the country control

### Requirement: Details bodies use page reading
In the Watch and About bodies, Down SHALL focus the next actionable control only when that control is already fully visible inside the body. Otherwise Down SHALL advance the body by about 75% of its visible height. Up SHALL behave symmetrically and SHALL return focus to the active tab at the top. Enter SHALL activate the focused control. Left, Right, and Back SHALL return to the active tab.

#### Scenario: Long About text is read before the trailer
- **WHEN** About shows a thirty-paragraph overview and a trailer, and the visitor presses Down repeatedly from the tab
- **THEN** every part of the overview becomes visible before focus reaches the trailer

#### Scenario: Watch attribution is always shown
- **WHEN** Watch has twelve Streaming and twelve Rent chips at 1280x720 and the visitor presses Down from the last chip
- **THEN** the attribution plate is fully visible and unobscured before focus reaches the source action

#### Scenario: Reading upward returns to the tab
- **WHEN** the visitor presses Up repeatedly from the source action
- **THEN** the body moves upward through the same content and focus returns to the active tab at the top

### Requirement: Internal navigation consumes its own close event
When Details resolves a Back or Escape event internally, the event SHALL be consumed so no document-level listener closes the panel during the same action.

#### Scenario: Internal Back does not close the panel
- **WHEN** a body handles Back by returning to its active tab
- **THEN** the panel remains open
- **AND** no global close handler runs for that event

### Requirement: Close controls are reachable by D-pad on every surface
Details, Add movies, Erase everything, and Show winner SHALL let a D-pad visitor reach their Close control. Up from the surface's first navigation level SHALL move focus to Close, and in Details Right from the About tab SHALL also reach it. Down or Left from Close SHALL return to the first level. Enter or Back on Close SHALL close the surface and return focus to its origin.

#### Scenario: Details Close is reached from a tab
- **WHEN** focus is on the Watch or About tab and the visitor presses Up
- **THEN** focus moves to the Details Close control with a complete focus indicator

#### Scenario: Details Close is reached laterally
- **WHEN** focus is on the About tab and the visitor presses Right
- **THEN** focus moves to the Details Close control

#### Scenario: Add movies Close is reached
- **WHEN** focus is on the first control of the current Add screen and the visitor presses Up
- **THEN** focus moves to the dialog Close control, and Down returns to that first control

#### Scenario: Erase everything Close is reached
- **WHEN** focus is on Cancel or Erase and the visitor presses Up
- **THEN** focus moves to the dialog Close control

#### Scenario: Close is activated
- **WHEN** a D-pad visitor presses Enter on any Close control
- **THEN** the surface closes and focus returns to the control or card that opened it

### Requirement: Focused elements are never obscured
A focused element SHALL NOT be covered, fully or partly, by the top status bar, the bottom rail, a panel, or a dialog. When focus moves to an element that is partly hidden, the owning scroll container SHALL bring it fully into view first.

#### Scenario: Focus sweep finds no obscured element
- **WHEN** browser automation moves focus through the board, Details Watch and About, Add movies, Erase everything, and Show winner with D-pad keys at every geometry matrix viewport
- **THEN** at every step `elementFromPoint` at the focused element's center and four inset corners returns that element or a descendant

### Requirement: Lost focus recovers on the next key
When focus rests on the document body, the next arrow key or Enter SHALL only place focus, without activating anything. Focus SHALL move to the active tab when Details is open, the first control of the current screen when Add movies is open, Close when Show winner is open, Cancel when Erase everything is open, and otherwise the selected card, or Add movies on an empty board.

#### Scenario: Focused element is removed inside Details
- **WHEN** the focused Details control is removed from the document and the visitor presses Down
- **THEN** focus moves to the active Details tab and no action runs

#### Scenario: Focus is lost inside Erase everything
- **WHEN** focus falls to the body while Erase everything is open and the visitor presses Enter
- **THEN** focus moves to Cancel and the board is not erased

#### Scenario: Focus is lost on the board
- **WHEN** focus falls to the body with no surface open and the visitor presses Right
- **THEN** focus moves to the selected card, or to Add movies when the board is empty, and votes and selection are unchanged

### Requirement: Two-tab Details navigation is spatially explicit
Left and Right SHALL move between Watch and About without wraparound, and Right from About SHALL move to the Details Close control. Down SHALL enter the active body, Up from a tab SHALL move to Close, lateral navigation from a body SHALL return to the active tab as declared, and Enter SHALL activate actionable controls.

#### Scenario: Tabs are traversed
- **WHEN** a keyboard or D-pad visitor uses Left or Right on a Details tab
- **THEN** focus moves from Watch to About, from About to Close, or from About back to Watch, and Left on Watch keeps focus on Watch

#### Scenario: Source action is independent
- **WHEN** a visitor reaches and activates the fixed source action
- **THEN** the external URL opens and the active tab remains unchanged

### Requirement: Country popover does not retain hidden focus or reflow
Opening the country list SHALL create an overlay that fills the Watch body below the fixed Details header, with a `Choose country` heading and the current country centered. The active option SHALL always be fully visible with a complete focus indicator. Cancel and apply SHALL close it, return focus to the country control, and prevent provider loading from changing the panel height.

#### Scenario: Country selection is applied
- **WHEN** a country is confirmed by pointer, touch, keyboard, or D-pad
- **THEN** the popover closes, focus returns to the country control, and provider chips refresh without moving the panel

#### Scenario: Country selection is canceled
- **WHEN** Escape or Back is activated inside the open popover
- **THEN** the prior country remains selected and focus returns to the visible country control

#### Scenario: Popover fills the Watch body
- **WHEN** the popover opens at 1280x720, 1920x1080, and 2560x1440
- **THEN** its rectangle equals the Watch body rectangle, the Details header stays visible, and the current country is centered

#### Scenario: Active option stays visible
- **WHEN** the visitor moves the active option with Up, Down, or a letter key
- **THEN** the active option is fully inside the listbox viewport with all four focus edges visible

### Requirement: Fixed panel regions retain complete focus
The Details Close, tabs, body controls, provider chips, trailer action, and fixed source action SHALL retain complete focus indicators while only the active body scrolls.

#### Scenario: A long About body scrolls
- **WHEN** the About content exceeds the body height and a visitor scrolls by D-pad
- **THEN** the header, tabs, Close, and source action remain fixed and the active element stays visible with a complete ring

### Requirement: Modal Close is named, visible, and top-right
Every modal or dialog SHALL expose a visible `x` Close control in the top-right corner with an accessible `Close ...` name, a shared hit target, and a complete focus indicator.

#### Scenario: Close is activated
- **WHEN** a keyboard or D-pad visitor activates the Close control
- **THEN** the surface closes, pending work is canceled, and focus returns to the declared trigger

#### Scenario: Close geometry is compared
- **WHEN** Add, winner, and clear-all dialogs are rendered at supported viewports
- **THEN** their Close controls use the same relative top and right inset, size, radius, and focus geometry

### Requirement: Add routes preserve key-driven cancellation
Removing visible Back controls SHALL NOT remove Escape or Back cancellation behavior, and SHALL NOT leave focus in hidden route content.

#### Scenario: A route is canceled
- **WHEN** Escape or Back fires while a subroute or async route is active
- **THEN** hidden controls are removed from the focus path, pending work is invalidated, and focus moves to a visible target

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

### Requirement: Focus indicators remain complete on all four sides
Every interactive focus surface SHALL expose a complete visible indicator on its top, right, bottom, and left boundaries, including controls at the edges of scroll, overflow, modal, dialog, carousel, list, and side-panel containers.

#### Scenario: Four focus edges are visible
- **WHEN** browser automation focuses each control kind at desktop and Mobile landscape viewports
- **THEN** pixel or geometry checks prove all four focus edges remain visible and meet the 3:1 non-text contrast threshold

### Requirement: Every TV focus surface proves D-pad navigation
Each TV focus surface SHALL be covered by automated browser or jsdom evidence for Enter activation, directional navigation, Escape/Back cancellation, focus return, and visible focus.

#### Scenario: A focus surface is navigated without a pointer
- **WHEN** a keyboard or D-pad-only test enters, traverses, activates, and leaves the surface
- **THEN** the test observes the declared focus destination and visible focus at every transition

### Requirement: Browser accessibility evidence runs in the pinned image
Chromium accessibility, geometry, smoke, and end-to-end tests SHALL run inside `mcr.microsoft.com/playwright:v1.66.0-noble` and SHALL NOT depend on a browser binary installed on the host or WSL.

#### Scenario: The browser suite runs in a container
- **WHEN** the repository's browser-test command starts
- **THEN** Chromium is provided by the pinned Playwright image and the host requires no Playwright browser install

### Requirement: Focus indication stays within control geometry
The shared focus indicator SHALL remain complete on all four sides without crossing a neighboring control or being clipped by an overflow, modal, carousel, list, or panel boundary.

#### Scenario: Adjacent controls are focused
- **WHEN** browser automation focuses either of two adjacent controls
- **THEN** the focused indicator is visible on all four sides and does not paint over the neighboring control

#### Scenario: Edge-aligned control is focused
- **WHEN** a first or last control inside a scroll or overflow container receives focus
- **THEN** all four indicator edges remain visible within the supported viewport

### Requirement: First-load keyboard activation is pointer independent
The first keyboard or D-pad activation SHALL reach and activate the declared initial target without depending on pointer state.

#### Scenario: Enter activates the first target
- **WHEN** a supported landscape board loads and the visitor presses Enter once
- **THEN** the initial target's documented activation completes and focus remains visible

### Requirement: Add title search completes without pointer input
The Add title-search path SHALL be operable from the Add trigger through query entry, Search, results, result activation, cancellation, and focus return using keyboard or D-pad events.

#### Scenario: WebOS remote adds a search result
- **WHEN** a visitor uses the Add dialog, enters a valid query, searches, focuses a result, and activates Enter using remote-equivalent events
- **THEN** one valid title is added through the existing pipeline and the dialog closes with focus on the declared result target

#### Scenario: WebOS remote cancels search
- **WHEN** the visitor activates Back or Escape from a search screen
- **THEN** the previous screen receives focus and no board state changes

### Requirement: Search focus exits are visible and bounded
Loading, errors, results, and cancellation SHALL keep focus on a visible enabled control inside the Add dialog or on the valid return target outside it.

#### Scenario: Request fails
- **WHEN** a title search request fails before results render
- **THEN** Search or Retry remains the focused useful control and the failure is announced

### Requirement: Details TV geometry is focus-safe
The Details workspace SHALL keep panel and carousel focus targets within their own visible regions at 16:9, 1800p, and 4K landscape sizes.

#### Scenario: Enter opens Details on TV
- **WHEN** Enter is activated on a selected card at a supported TV viewport
- **THEN** the right-side panel opens, focus enters the panel, and no focused control is hidden beneath the carousel or panel boundary

#### Scenario: Back closes TV Details
- **WHEN** Back or Escape closes the panel at the tab level
- **THEN** focus returns to the still-visible selected card or its surviving Details action

### Requirement: Card accessible names include slot and metadata
Each card's accessible name SHALL state its slot, the board size, the complete title, the year or `No year`, and the score or `No score`, as in "Slot 3 of 6, Heat, 1995, TMDB score 8.0". Visual badges SHALL be hidden from assistive technology so nothing is announced twice. Selection SHALL remain exposed through `aria-selected`.

#### Scenario: A truncated title is announced in full
- **WHEN** assistive technology reads a card whose visible title is truncated
- **THEN** the accessible name contains the complete title, slot, year, and score

#### Scenario: Axe audit passes
- **WHEN** the axe-core audit runs on a board with selected, unselected, scored, and unscored cards
- **THEN** it reports no violations

### Requirement: Winner dialog has equivalent input navigation
The winner dialog SHALL support pointer, keyboard, touch, and remote-control navigation. Opening it SHALL focus Close, Enter SHALL activate the visible Close control, Escape or Back SHALL cancel the dialog, and cancellation SHALL return focus to the Show winner control that opened it.

#### Scenario: Keyboard opens and cancels the reveal
- **WHEN** a keyboard or D-pad visitor activates Show winner after full allocation
- **THEN** the results dialog opens with focus on Close
- **AND** Escape or Back closes it and returns focus to Show winner

#### Scenario: Close is activated
- **WHEN** Enter is activated while Close is focused
- **THEN** the results dialog closes and focus returns to Show winner

### Requirement: Winner results remain readable and focus-safe
The dialog's result body SHALL support directional page reading without obscuring focused elements beneath fixed dialog chrome. A focused control SHALL show a complete visible indicator on all four sides, and the dialog SHALL report its label and current scrollable result region to assistive technology.

#### Scenario: D-pad reads a long result list
- **WHEN** a remote-control visitor moves Up or Down through results that exceed the available dialog height
- **THEN** the visible scroll region moves to keep the current reading position visible
- **AND** focused controls remain fully visible

#### Scenario: Focus indicator is complete
- **WHEN** Close or another focusable result control is focused at any supported viewport
- **THEN** a complete indicator is visible on its top, right, bottom, and left sides

#### Scenario: Screen reader receives the dialog structure
- **WHEN** assistive technology enters the winner dialog
- **THEN** it announces the winner dialog label and the ranked results region without relying on decorative animation or color alone
