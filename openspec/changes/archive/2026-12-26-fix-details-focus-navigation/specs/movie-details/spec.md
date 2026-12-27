# Spec Delta

## ADDED Requirements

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
