# Proposal

## Why

The custom country list is confirmed by keyboard only, does not react consistently to pointer selection, and remounts a controller after every country change. The resulting listener accumulation can leave the popover open and can prevent provider refresh from running for the selected country.

## What Changes

- `#country-control` SHALL remain a real button and SHALL display the country name plus ISO code, for example `Spain (ES)` or `Russia (RU)`.
- The country selector SHALL use one persistent controller and delegated click/touch/keyboard activation instead of remounting after every change.
- A confirmed country SHALL close the popover immediately, update the button, persist the ISO code, return focus, clear stale providers, and start the selected-title provider flow.
- Provider work SHALL be canceled or invalidated by title and country generation so a stale response MUST NOT update controls or rendered providers.
- A successful title-provider response MAY be reused to derive availability for another country without duplicating the same title endpoint request.
- Streaming and Rent SHALL each show an honest empty message when that category has no providers for the selected country.
- A failed provider request SHALL show a country-specific error and Retry state and SHALL NOT be presented as an empty successful result.
- Automated scenarios SHALL cover Spain (`ES`) and Russia (`RU`) across click, touch, keyboard, D-pad, populated, partial-empty, empty, failed, Retry, and rapid-switch paths.

## Capabilities

### New Capabilities

- `watch-availability`: Own country selection, selected-country persistence, provider refresh, per-category empty states, failures, Retry, cancellation, and stale-response protection.

### Modified Capabilities

- `accessibility`: Require pointer/touch/keyboard/D-pad equivalence, predictable focus return, live status, and stable country-control naming.
- `metadata-fetch`: Require one coordinated provider request path per current title/country state with cancellation, deduplication, bounded caching, and stale invalidation.

## Impact

- `src/components/WatchAvailability.astro`, country selector markup, and provider category rendering.
- `src/scripts/country-selector-controller.ts`, `watch-panel-controller.ts`, and Details panel event ownership.
- `src/lib/watch-region.ts`, `watch-provider.ts`, and request-coordinator integration.
- Unit, integration, and Chromium suites for Spain and Russia, listener stability, provider refresh, empty/error distinction, Retry, focus, and stale requests.
