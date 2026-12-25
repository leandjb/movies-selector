# Design

## Context

The page currently calls TMDB first and, after a miss or failure, calls
`https://v3.sg.media-imdb.com/suggestion/x/<tt-id>.json` directly from
`src/lib/metadata/resolve.ts`. TMDB answers cross-origin requests, but the IMDb
suggestion origin does not permit GitHub Pages to read the response. The existing
queue, in-flight deduplication, session cache, timeout, 429 retry, and four-request
per-movie ceiling remain valid and SHOULD be preserved.

The current source doubles prove JSON normalization but cannot enforce browser CORS.
An end-to-end resolution test must therefore assert the shipped URL and request
shape in a real browser against controlled, deterministic test responses. No
application backend exists, and this change MUST remain deployable as a static
Astro site on GitHub Pages.

## Goals / Non-Goals

**Goals:**

- Keep TMDB as the direct, first metadata source whenever a valid TMDB v3 key is
  present.
- Make IMDb a CORS-readable fallback on deployed origins, including keyless builds.
- Keep IMDb as the fallback metadata authority and preserve its title/year/poster
  normalization and score omission.
- Preserve queue pacing, deduplication, caching, timeout behavior, bounded 429
  retries, and the existing four-request maximum per movie.
- Prevent caller input, TMDB credentials, cookies, and arbitrary headers from
  reaching the fallback transport.
- Prove the behavior with automated unit, integration, browser, build-output, and
  repository guard tests; no acceptance task MAY require manual inspection.

**Non-Goals:**

- Adding an application-owned backend, serverless function, or public proxy.
- Obtaining or storing an IMDb account credential or an unofficial API key.
- Adding ratings from IMDb or changing the TMDB score display contract.
- Replacing TMDB with IMDb or removing the keyless fallback.
- Reworking board, persistence, voting, link parsing, or card presentation beyond
  provider attribution.
- Automatically accepting arbitrary CORS-proxy or metadata URLs supplied at runtime.

## Decisions

### D1 - Preserve one resolver chain with an explicit transport boundary

`createResolver` SHALL continue to expose the same public operations. Its `resolve`
path SHALL perform:

```text
IMDb id
   |
   +-- TMDB configured? -- no --> IMDb CORS transport
   |
  yes
   |
TMDB find -- hit --> TMDB summary
   |
  miss / non-2xx / timeout / network / CORS error
   |
IMDb CORS transport
```

The resolver SHALL NOT know the proxy's response internals beyond receiving a
normal `Response`. `src/lib/metadata/imdb.ts` SHALL own two pure URL concerns:

1. Build the fixed IMDb suggestion upstream from a validated IMDb title id.
2. Wrap that complete URL with `https://proxy.cors.dev/` so browser code never
   fetches the upstream directly.

The existing normalizer SHALL remain the authority for converting the IMDb
suggestion payload into `Details`.

*Alternatives considered*: direct IMDb access was rejected because the deployed
origin cannot read the 200 response; the dead `api.imdbapi.dev` provider was
rejected because it currently has no DNS resolution; an application-owned
serverless proxy was rejected because it violates the static-hosting constraint.

### D2 - Use a single, fixed CORS transport and no fallback-proxy roulette

IMDb fallback requests SHALL use only `proxy.cors.dev`. The application MUST NOT
rotate through public proxies or accept a proxy base from environment variables,
query parameters, local storage, or visitor input.

The browser request SHALL be a simple `GET` with `credentials: "omit"`, the existing
abort signal, and no custom request headers. The upstream SHALL be the fixed
`v3.sg.media-imdb.com` suggestion origin plus an encoded `tt` identifier. This
keeps the page CORS-compatible without a preflight and prevents submitted text from
changing the transport origin or upstream host.

*Alternatives considered*: multiple public proxies would increase reliability only
theoretically; the archived implementation shows that rotating proxies added
latency, 429 exposure, and operational ambiguity. Direct `fetch` remains the
TMDB-only transport because TMDB supports the Pages origin.

### D3 - Reuse the existing bounded error policy

The CORS transport SHALL enter the existing `getJson` path, so its HTTP 429 response
uses `Retry-After` or the bounded jittered backoff. Other non-success responses,
browser CORS/network failures, invalid JSON, and unusable IMDb payloads SHALL fail
without retry. A non-429 CORS-transport failure SHALL not cause a second direct
IMDb attempt.

With one TMDB attempt plus its one permitted 429 retry and one IMDb transport
attempt plus its one permitted 429 retry, `MAX_REQUESTS_PER_MOVIE` SHALL remain
four. The queue and its per-ID cache SHALL remain the only owners of concurrency
and duplicate suppression.

*Alternatives considered*: retrying every transport error was rejected because it
can amplify an upstream or browser failure. A separate IMDb queue was rejected
because it would duplicate rate-limit, deduplication, and pacing logic.

### D4 - Keep credentials and visitor data out of the transport

Only a validated IMDb title id SHALL be incorporated into the transport URL.
`PUBLIC_TMDB_API_KEY` SHALL remain confined to TMDB URL construction and SHALL
never be appended to or placed in an IMDb request. `credentials: "omit"` SHALL
prevent browser cookies or ambient credentials from being sent to the transport.
No authorization, referrer policy override, or custom provider header SHALL be
added.

The transport sees the fixed upstream URL and the requester's network address as a
consequence of acting as an intermediary. The page SHALL disclose the transport in
provider credits, and docs SHALL describe this operational dependency.

*Alternatives considered*: forwarding an `Origin` or provider-specific header was
rejected because a simple GET can rely on the proxy's CORS contract and custom
headers would trigger a preflight. Hosting a worker to hide network origin was
rejected as an application-backend addition.

### D5 - Make CORS behavior an automated contract, not a manual smoke task

The test strategy SHALL use four deterministic layers:

1. **Unit red tests** SHALL verify that the IMDb URL is exactly
   `https://proxy.cors.dev/` plus the fixed encoded suggestion URL; the request is
   a simple GET with `credentials: "omit"`; and the resolver never issues a request
   whose outer host is `v3.sg.media-imdb.com`.
2. **Integration red tests** SHALL route both TMDB and transport responses through
   the existing network doubles, prove TMDB-first ordering, prove a TMDB miss moves
   to IMDb, prove keyless builds make no TMDB request, and prove a failed
   transport leaves honest placeholders.
3. **Browser red tests** SHALL intercept the fixed transport origin in Playwright
   and return controlled success and failure responses. The success response MUST
   hydrate the shipped page from the deployed GitHub Pages origin; a guard MUST
   abort and fail if the page attempts the direct IMDb origin.
4. **Build and repository guards** SHALL inspect production output and fixtures for
   the approved transport allowlist, direct IMDb browser requests, leaked TMDB
   credentials, and stale claims that no CORS transport is used.

Live external requests SHALL NOT gate `pnpm test`; deterministic browser
interception proves the application's CORS posture while avoiding flaky network
availability in CI. The implementation tasks SHALL first add and run these tests
red, then implement the smallest source and docs changes, then refactor with the
same suite green.

*Alternatives considered*: a live `cors.dev` call in every CI job was rejected as
non-deterministic. A Node-only network double was rejected as insufficient
because Node does not enforce browser CORS.

### D6 - Limit the change surface

The source behavior change SHALL be concentrated in the IMDb URL builder and the
resolver's request options. Board state, card rendering, details-page behavior,
link parsing, persistence, and queue semantics SHALL remain unchanged except where
provider attribution needs a text update.

The `Details` payload from IMDb SHALL continue to contain only title, year, and
poster. Any proxy envelope, error text, HTML response, or extra upstream field SHALL
not enter the board model unless the existing normalizer recognizes the expected
IMDb suggestion shape.

*Alternatives considered*: creating a provider registry and multiple adapters was
rejected because there are only two fixed sources and a generalized abstraction
would add type and test surface without changing the incident.

## Risks / Trade-offs

- [The CORS transport is a third-party operational dependency] -> TMDB remains the
  primary source; failure leaves honest placeholders, and the dependency and
  request budget are covered by automated tests. No credential is shared.
- [The transport or IMDb changes its response behavior] -> The normalizer rejects
  malformed payloads, integration fixtures cover the expected shape, and browser
  failure degrades to placeholders rather than fabricated content.
- [A transport may observe public request identifiers and requester network data]
  -> Requests contain only a fixed, public IMDb title id and `credentials: "omit"`;
  TMDB credentials and browser cookies are never included, and the dependency is
  disclosed.
- [A direct IMDb URL remains somewhere in the bundle as nested upstream text]
  -> Generated-output guards SHALL inspect fetch destinations and URL-builder
  behavior rather than naively banning the upstream hostname string.
- [Node network doubles do not enforce CORS] -> Browser tests in Playwright SHALL
  exercise the shipped page at a Pages-like origin and reject direct IMDb calls.
- [Current source and provider documentation conflict with the new transport]
  -> Repository guard tests and documentation tasks SHALL update all stale
  direct-fetch, "no proxy", and runtime-target claims in the same change.
- [The transport may rate-limit] -> The existing 429 retry policy, queue pacing,
  in-flight deduplication, session cache, and four-request ceiling constrain load.

## Migration Plan

1. Land tests before source changes and observe the targeted red failures.
2. Add the CORS-transport URL builder and transport request options while retaining
   the existing resolver and queue interfaces.
3. Update network doubles, integration fixtures, attribution, and documentation.
4. Run `pnpm test:unit`, `pnpm test:integration`, `pnpm test:a11y`, `pnpm build`,
   `pnpm exec astro check`, and `pnpm exec openspec validate
   fix-metadata-cors-fallback --strict`; all gates SHALL pass automatically.
5. Merge and deploy all source, test, spec, and documentation changes together.
   Existing local-storage boards require no migration; unresolved cards MAY retry
   when next opened.

Rollback SHALL be a single repository revert and redeploy. Rollback restores the
previous TMDB behavior and the known IMDb CORS defect; it does not require a data
migration or secret rotation because no new credential is introduced.
