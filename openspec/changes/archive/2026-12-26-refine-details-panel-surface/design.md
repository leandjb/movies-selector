# Design

## Context

The current side panel has three tabs, a repeated year/source identity block, poster rendering in About, cast, a standalone Links body, and a country list that participates in document flow. Those elements duplicate card data, increase scroll depth, and make the panel respond visibly when async Details or provider state changes.

## Goals / Non-Goals

**Goals:**

- Reduce Details to Watch and About.
- Keep identity and the board card as the single source of title, year, and score.
- Make About editorial and compact.
- Make Watch predictable for pointer, keyboard, touch, and D-pad.

**Non-Goals:**

- Remove network coordination, region policy, or provider honesty rules.
- Add provider logos, new metadata sources, or IP geolocation.
- Replace the fixed panel with a modal.

## Decisions

### Two-tab composition

The tablist SHALL contain Watch and About only. The old Links body SHALL be removed. A source action SHALL remain outside the tablist:

```text
[ Movie title                             x ]
[ Watch ]                      [ About ]
[ active body scrolls                     ]
[ Open on TMDB / IMDb                    ]
```

The source is TMDB when a TMDB reference exists and IMDb otherwise. This is a direct anchor rather than a tab because it navigates externally and does not switch panel state.

### About hierarchy

About SHALL follow this order:

```text
DETAILS
Duration   [2h 50m]
Genres     [Action] [Crime]

STORY
Overview text

[Watch trailer] when available
```

The panel header title is the only title occurrence. Poster, year, TMDB score, source metadata, and cast SHALL be removed. The alternative of retaining a compact poster was rejected because it consumes fixed panel height and repeats the movie card without improving About's purpose.

### Watch hierarchy

Watch SHALL follow this order:

```text
[ Colombia (CO) v ]

STREAMING
[Netflix] [Apple TV+]

RENT
[Prime Video]
```

Provider chips SHALL wrap and remain direct external actions. Empty and error states replace the chips within their category; they SHALL NOT fabricate provider data.

### Country popover

The supported-country listbox SHALL be an anchored overlay constrained to the Watch body, not a normal-flow block. It SHALL keep an explicit focus index, visible option ring, letter navigation, and one persistent controller. On apply or cancel, focus returns to `country-control`; provider work cannot reopen or resize the popover.

### Focus levels

The panel keeps tab, body, and control levels. Left/Right at the tab level switches Watch/About only. Down enters the active body. Up/Down moves through visible Watch controls or scrolls About. Escape/Back first closes an open country popover, then returns control/body to the tab, and only from the tab closes the panel. The fixed source action is a separate body-exit action and is not assigned tab semantics.

## Risks / Trade-offs

- **[TMDB data becomes less complete in the panel]** -> The change intentionally removes duplicated and low-value fields while preserving overview, duration, genres, trailer, and external source honesty.
- **[Country popover clips against panel overflow]** -> Anchor and clamp it to the panel body, reserve focus gutter, and test the first/last option at supported viewports.
- **[Existing complete-Details tests fail after fields are removed]** -> Replace them with tests for the approved minimal contract rather than deleting coverage without substitution.
- **[Source action competes with tabs]** -> Keep it outside the tablist and at a fixed bottom region so role and navigation semantics remain unambiguous.

## Migration Plan

1. Add failing Arrange-Act-Assert tests for two tabs, no meta/poster/cast/duplicate identity, About chips/order, Watch chips, fixed source URL, popover geometry, and D-pad behavior.
2. Run focused unit, integration, and Dockerized Playwright tests and observe the intended failures.
3. Simplify `DetailsPanel.astro` and rendering so only title, Close, two tabs, active body, and source action remain.
4. Refactor About into Details/Story blocks and Watch into country/Streaming/Rent chip groups.
5. Refine panel controller tab types and source-action focus without changing selected-card generation or network stale guards.
6. Run focused suites, Impeccable detection, `astro check`, the Playwright container, and full unit/integration/a11y proof.
7. Roll back the presentation only if provider or selection synchronization fails; do not restore obsolete fields to hide a controller defect.

## Open Questions

None. The external trailer action remains optional and SHALL render only when a trailer URL exists.
