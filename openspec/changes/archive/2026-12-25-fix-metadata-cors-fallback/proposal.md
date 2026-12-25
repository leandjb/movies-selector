# Proposal

## Why

GitHub Pages imports can add a movie card, but the browser blocks the IMDb suggestion
response because that upstream does not send CORS headers for the deployed origin. The
current fetch layer treats this browser error like any other source failure, so keyless
builds and TMDB misses leave valid IMDb links permanently unhydrated even though the
upstream returns HTTP 200. A CORS-readable transport is needed to keep both required
metadata sources functional without adding an application backend.

## What Changes

- Keep TMDB as the first metadata source and continue calling its public API directly
  from the browser because it supports CORS.
- Replace the browser-incompatible direct IMDb fallback with an allowlisted CORS
  transport while preserving the existing IMDb suggestion payload and normalization.
- Preserve the fallback chain when TMDB is disabled: a keyless build SHALL hydrate IMDb
  links through the same CORS-readable IMDb path and MUST NOT call TMDB.
- Bound transport attempts, retries, and timeouts so a failed IMDb fallback degrades to
  the existing honest placeholder state without retry amplification.
- Add automated regression coverage for source ordering, keyless operation, CORS-transport
  URL construction, failure fallback, request bounds, and built-site host allowlisting.
- Update product and provider documentation to name the CORS transport and its
  operational dependency; no proxy credentials or user data MAY be exposed.
- Define all implementation work test-first with red, green, and refactor verification,
  using pnpm commands only and requiring no human or manual verification step.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `metadata-fetch`: Require a CORS-readable IMDb transport after TMDB failure, while
  preserving source order, honest placeholders, bounded retries, and CORS-safe
  requests.
- `static-deployment`: Permit the narrowly allowlisted metadata CORS transport in the
  static deployment and require the built site to disclose the transport dependency.
- `tmdb-credentials`: Preserve IMDb fallback hydration in keyless builds through the
  CORS-readable path without issuing a TMDB request.

## Impact

- **Code**: `src/lib/metadata/imdb.ts` gains a fixed CORS-transport URL; the resolver
  and queue retain their public interfaces, source order, timeout, retry budget, and
  deduplication behavior.
- **Specs**: `metadata-fetch`, `static-deployment`, and `tmdb-credentials` receive
  delta requirements for the IMDb transport and keyless behavior.
- **Tests**: Unit and integration doubles MUST distinguish TMDB, IMDb direct, and
  CORS-transport requests; generated-output guard tests MUST verify the shipped
  allowlist. Test cases MUST be written in Arrange/Act/Assert form and observed red
  before implementation.
- **Docs**: `PRODUCT.md`, `README.md`, and provider attribution text are updated to
  describe the CORS transport instead of the false direct-browser claim.
- **Infrastructure**: The application remains a static Astro site on GitHub Pages.
  The fallback depends on `proxy.cors.dev` for cross-origin transport, while IMDb
  remains the metadata authority and no backend owned by this project is introduced.
