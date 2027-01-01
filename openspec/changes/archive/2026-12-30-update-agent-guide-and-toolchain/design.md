# Design

## Context

See `proposal.md` for the motivation. The current state was observed on 2026-12-30:

```
  ENVIRONMENT                     NODE          COREPACK        PNPM BOOTSTRAP
  host (WSL)                      24.21.0       0.37.0          corepack (packageManager)
  Dockerfile toolchain stage      node:24-*     bundled, varies corepack prepare --activate
  CI unit-integration / build     setup-node 24 bundled, varies corepack enable
  CI a11y / e2e (container)       26 + setup-node 24  bundled      corepack enable
  compose browser-test/e2e/...    26.15.0       none            curl get.pnpm.io, PNPM_VERSION=12.30.1 (x5)
```

- The AAA checker already exists in `tests/support/aaa.ts`. It walks every `tests/**/*.test.ts`.
- `pnpm test` currently includes the `a11y` project, which needs Chromium. The Docker `test` service runs only unit and integration.
- The in-flight change `verify-critical-journeys-e2e` (30 of 31 tasks done) owns the end-to-end and live-smoke levels. This change edits the same Compose services and CI jobs, so that change MUST be archived first.

## Goals / Non-Goals

**Goals:**
- One committed source for each toolchain version, and one bootstrap path used everywhere.
- Browser and end-to-end suites provably run only in Docker, locally and in CI.
- A fast, separate CI signal for AAA conformance, the Docker-only guards, and toolchain pins.
- A contributor guide that encodes the approved ten-change order and per-change reference reconciliation.

**Non-Goals:**
- No application UI or runtime behavior changes.
- No removal of obsolete tests or Docker artifacts. The final change, `prune-obsolete-tests-and-docker-artifacts`, owns that work.
- No change to the Playwright image tag or the Chromium 79 revision.

## Decisions

### D1. The guide's change order and reconciliation rule

`AGENTS.md` lists the ten changes in this order:

```
  1 update-agent-guide-and-toolchain
  2 polish-board-controls
  3 stabilize-board-geometry
  4 redesign-movie-card
  5 refine-details-panel
  6 harden-dpad-focus
  7 fix-country-selector-full-list
  8 add-portrait-mobile-feed
  9 redesign-winner-reveal
  10 prune-obsolete-tests-and-docker-artifacts
```

Each dependent change corrects the reference statements its own scope makes stale. This rule was chosen over updating every reference document up front. Up-front updates would describe behavior that does not exist yet, and the owner rejected them during exploration (decision "C1").

### D2. Toolchain pins live in three committed sources

| Pin | Source | Consumers |
|---|---|---|
| Node 24 exact (`24.21.0`) | `.node-version` | Dockerfile `FROM node:<v>-bookworm-slim`, `actions/setup-node` `node-version-file` |
| Corepack exact (`0.37.0`) and SHA-512 | `scripts/toolchain.env` | `scripts/bootstrap-toolchain.sh` |
| pnpm | `package.json` `packageManager` | Corepack (`corepack prepare --activate`) |

A unit guard asserts three things: the Dockerfile `FROM` tag equals `.node-version`; no other file contains a pnpm version literal; and no file contains `get.pnpm.io`.

Alternatives considered:

- **Rely on Node's bundled Corepack by pinning only Node.** Rejected. The Playwright image runs Node 26.15.0, which has no Corepack, so this does not cover the browser images.
- **Install Corepack with `npm i -g`.** Rejected because `AGENTS.md` forbids `npm` and `npx`.
- **`pnpm/action-setup` in CI.** Rejected because it keeps a second bootstrap mechanism next to Docker.

### D3. One bootstrap script, used everywhere

`scripts/bootstrap-toolchain.sh` (POSIX sh) works in four steps:

```
  read scripts/toolchain.env (COREPACK_VERSION, COREPACK_SHA512)
          |
  corepack --version == COREPACK_VERSION ? --yes--> skip download
          | no / missing
          v
  curl -fsSL registry tarball corepack-<v>.tgz
  verify SHA-512 (openssl dgst / sha512sum) --mismatch--> exit 1
          |
  unpack to /usr/local/lib/corepack, link bin
          v
  COREPACK_ENABLE_DOWNLOAD_PROMPT=0 corepack enable && corepack prepare --activate
```

Downloading the published archive over HTTPS with `curl` is not an invocation of the `npm` CLI. The integrity value is the registry's published `dist.integrity` for that version, recorded once. The implementation task re-derives it with an automated check.

### D4. Browser services use a prebuilt browser-toolchain image

A new Dockerfile stage `browser-toolchain` is built `FROM mcr.microsoft.com/playwright:v1.66.0-noble`. It copies the bootstrap files and runs the bootstrap once at build time. The `browser-test`, `e2e`, and `e2e-record` services use this image. `e2e-legacy` keeps its own stage `FROM` the pinned image and runs the same bootstrap. This removes a network installer run on every container start, and the version drift that came with it.

### D5. A container marker gates host execution

Every project image sets `ENV SHORTLIST_CONTAINER=1`. A shared support function in `tests/support/container.ts` runs in the global setup of `a11y`, `e2e`, and `e2e-live`. When the marker is absent, it throws an error that names the matching Compose command.

`/.dockerenv` detection was rejected because Podman and some CI runtimes do not create it, while the explicit marker is under the project's control.

`pnpm test` becomes unit plus integration. `pnpm test:a11y` stays as the command that runs inside `browser-test`.

### D6. A toolchain smoke level and the first CI job

- **New level.** `tests/toolchain/toolchain.smoke.test.ts` is a new Vitest project named `toolchain`. It is excluded from `pnpm test` and runs through `pnpm test:toolchain`. It verifies:
  - **AAA:** runs `checkAaa` over every `tests/**/*.test.ts`.
  - **Docker-only guards:** spawns `pnpm test:e2e` and `pnpm test:a11y` without the marker and expects a non-zero exit plus the Compose command.
  - **Versions:** runs the bootstrap on the host, then `docker compose run --rm test` and `docker compose run --rm browser-test` with `corepack --version && pnpm --version`, and compares both versions with the pins.
- **New CI job.** `toolchain-smoke` runs on the bare runner. Build and deploy need it. Because `ci-workflow.test.ts` derives "test jobs" automatically, the job joins the deploy gate without special cases.
- **Existing CI jobs.** The `a11y` and `e2e` jobs switch from `container:` plus `setup-node` to `docker compose run --rm browser-test` and `docker compose run --rm e2e`. The e2e engine matrix is passed through `E2E_ENGINES`.

## Risks / Trade-offs

- **[Risk] The registry archive URL or integrity value changes.** → The pin is immutable per version, and the bootstrap fails closed on mismatch.
- **[Risk] Building the browser-toolchain image adds time to the first CI run.** → It replaces a network install on every run, and Compose build caching amortizes the cost.
- **[Risk] Removing `a11y` from `pnpm test` hides accessibility failures locally.** → The guide documents `docker compose run --rm browser-test`, and CI keeps the `a11y` job in the deploy gate.
- **[Risk] Corepack 0.37.0 is incompatible with pnpm 12.30.1.** → The toolchain smoke proves activation in every image before other jobs rely on it.

## Migration Plan

1. Archive `verify-critical-journeys-e2e`.
2. Land the guards red. Then add the pins and the bootstrap, and switch the Dockerfile, Compose, and CI.
3. Rollback is reverting this change: every edit is limited to tooling, documentation, and tests.
