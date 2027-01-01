# Agent Guide

This file is the entry point for automated contributors. It points to the sources of truth and states the rules that apply to every change. It does not copy those sources.

## Project

The Shortlist is a single-page movie-night voting board: visitors paste IMDb links, set a vote budget, vote in private, and reveal the winner. `PRODUCT.md` is the authority on what the product is and what it must do. The current stack is an Astro static site written in strict TypeScript (no UI framework, no backend), tested with Vitest at unit, integration, accessibility, end-to-end, live smoke, Compose smoke, and toolchain smoke levels, and deployed to GitHub Pages. Movie data comes from TMDB first and IMDb as the direct fallback. The package manager is pnpm; npm and npx MUST NOT be used.

## Architecture and Resource Limits

- Stateful UI concerns SHALL use strict TypeScript object-oriented classes for cohesive controllers or Astro web-component behavior. Pure deterministic domain logic SHOULD remain functional.
- Constructors SHALL inject document/window, storage, limits, and asynchronous dependencies where those dependencies affect behavior.
- The one `LimitPolicy` SHALL centralize cross-module limits for input, response, storage, DOM, and network work. A module MUST NOT invent duplicate limits for the same concern.
- External input SHALL be bounded before splitting or regular-expression processing. Remote response bodies SHALL be size-bounded while streaming, and restored collections SHALL be normalized before reaching controllers or the DOM.
- Asynchronous work SHALL use bounded concurrency, retry, timeout, and cancellation. Stale user-driven requests SHALL NOT update the UI.
- `src/lib/request-coordinator.ts` SHALL own the single application network budget, interactive/background priority, bounded aging, deduplication, session caching, cancellation, timeout, and retry boundaries. Metadata, search, Details, regions, providers, and imports SHALL submit through it rather than call `fetch` directly.
- Every new TV focus surface, dialog, panel, carousel, list, and destructive action SHALL prove keyboard and D-pad-equivalent navigation through browser or jsdom automation. Enter activation, Escape/Back cancellation, focus return, visible focus, and a complete visible indicator on all four sides SHALL be covered.

## Reference Files

`AGENTS.md` SHALL own contributor workflow, reference-first dependencies, and completion proof. Each other source SHALL own its named concern: `PRODUCT.md` owns product behavior, `DESIGN.md` owns readable visual and interaction rules, `.impeccable/design.json` owns paired machine-readable design recipes, `.impeccable/config.json` owns justified detector exceptions, and `README.md` owns setup and commands.

- `PRODUCT.md` — product purpose, users, stack, and constraints
- `DESIGN.md` — design tokens, components, and visual rules
- `.impeccable/design.json` — machine-readable design tokens and component recipes
- `.impeccable/config.json` — impeccable detector ignores, each with a recorded reason
- `openspec/config.yaml` — OpenSpec project configuration
- `openspec/specs/` — current behavior specifications
- `README.md` — setup, commands, and project layout
- `src/lib/` — pure domain modules (links, board, votes, winner, queue, storage, gist, TMDB and IMDb clients)
- `src/components/` — Astro components, with pages in `src/pages/` and the board and details controllers in `src/scripts/`
- `src/styles/` — design tokens, glass panes, layout, and component styles
- `tests/unit/` — pure-module, token-contrast, build-output, and repository guard tests
- `tests/integration/` — pages rendered with the Astro Container API and driven in jsdom with network doubles
- `tests/a11y/` — the built site in Chromium: axe-core, pixel-sampled contrast, theme, and keyboard tests
- `.github/workflows/` — CI and deployment workflows

## Normative Language

Specifications, designs, and tasks MUST use the keywords defined in RFC 2119 and clarified by RFC 8174 (MUST, MUST NOT, SHALL, SHALL NOT, SHOULD, SHOULD NOT, MAY) in their normative sense, which applies only when they are written in uppercase. Optional behavior SHOULD be marked with MAY. All code, comments, documentation, specifications, and commit messages MUST be written in English.

## Test-Driven Development

1. Every behavior change MUST follow red, green, refactor: write a failing test that encodes the spec scenario, run it and observe the failure, then implement until it passes, then refactor with the suite green.
2. Every test body at the unit, integration, accessibility, end-to-end, live smoke, Compose smoke, and toolchain smoke levels MUST be laid out as Arrange, Act, Assert, with each phase marked by an ordered comment (`// Arrange`, `// Act`, `// Assert`).
3. A task is complete only when an automated command (test, build, linter, detector, accessibility audit) proves it. Tasks and acceptance criteria MUST NOT depend on human or manual verification steps, such as visual checks or "open the browser and confirm".
4. Redundant or obsolete tests SHALL be removed only in a final cleanup pass after superseding behavior changes. Removal MUST use evidence from a requirement-to-test inventory and full-suite automated proof (unit, integration, accessibility), and SHALL NOT reduce active scenario coverage or replace automated proof with human/manual verification.

## Design System

- `DESIGN.md`, `PRODUCT.md`, `.impeccable/design.json`, and `.impeccable/config.json` are the source of truth for the product's look and feel. Read them before touching UI; token values live there and MUST NOT be copied into this file.
- Restyling MUST NOT happen without an explicit instruction. Fixing a defect or adding a feature MUST reuse the existing tokens and components.
- Reference contracts and paired Impeccable component recipes SHALL be reconciled before UI implementation. The impeccable detector MUST pass before a UI change is complete.
- Text and interactive states MUST meet WCAG 2.2 AA contrast.
- The impeccable detector (checked over the built site by `tests/unit/impeccable-detect.test.ts`) and the automated accessibility audit (`pnpm test:a11y`) MUST pass before a UI change is complete.
- A token change MUST update `DESIGN.md` and `.impeccable/design.json` together.
- New entries in `.impeccable/config.json` MUST carry a recorded reason.

## OpenSpec Workflow

Changes follow propose, apply, archive. A change lives in `openspec/changes/<name>/` with a proposal, design, spec deltas, and tasks. `pnpm exec openspec validate <name> --strict` MUST pass before the change is applied. Apply works through the tasks in order, ticking each one only when an automated command proves it. Archive moves the finished change into the specs. The OpenSpec skills live in the local-only `.agents/skills/` directory, which git ignores; the `pnpm exec openspec` CLI works everywhere, including CI.

## Reference-First Change Sequence

Contributor workflow is the first implementation prerequisite. Each change SHALL reconcile `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, and `README.md` statements that its own scope makes stale in the same change as its implementation. A change MUST NOT be archived while a reference source contradicts the behavior it ships. Later conflicts MUST be reconciled through OpenSpec.

The approved ten-change dependency order is:

1. `update-agent-guide-and-toolchain`
2. `polish-board-controls`
3. `stabilize-board-geometry`
4. `redesign-movie-card`
5. `refine-details-panel`
6. `harden-dpad-focus`
7. `fix-country-selector-full-list`
8. `add-portrait-mobile-feed`
9. `redesign-winner-reveal`
10. `prune-obsolete-tests-and-docker-artifacts`

UI implementation SHALL begin only after reference contracts and paired Impeccable recipes are reconciled. All Chromium-backed accessibility, geometry, smoke, and end-to-end suites SHALL run in `mcr.microsoft.com/playwright:v1.66.0-noble`; host or WSL Playwright browser installation SHALL NOT be required. Accessibility, end-to-end, live smoke, and fixture-recording suites MUST run only through Docker Compose. Their documented entry points are `docker compose run --rm browser-test`, `docker compose run --rm e2e`, `docker compose run --rm e2e-legacy`, `docker compose run --rm e2e-live`, and `docker compose run --rm e2e-record`; a direct host command is NOT supported.

The final cleanup change SHALL remove obsolete components and tests only after a requirement-to-test inventory proves replacement coverage. Full unit, integration, and accessibility proof SHALL remain green, and the cleanup SHALL NOT reduce active behavior coverage.

Application-authored artifacts and UI copy SHALL be English-only. Copy SHALL use plain-language, familiar verbs, short sentences, and direct recovery instructions. Application-authored UI SHALL use no application-authored emoji or pictographic decoration. Text labels and geometric state MUST communicate meaning without emoji.

## Commands

Use pnpm only. Run all commands from the repository root.

- `pnpm install` — install dependencies
- `pnpm dev` — serve the site with the Astro dev server on port 4321
- `pnpm build` — build the static site into `dist/`
- `pnpm exec astro check` — type-check the site
- `scripts/bootstrap-toolchain.sh` — install the pinned Corepack when needed and activate the pnpm version from `package.json`
- `pnpm test` — run the unit and integration levels (`pnpm test:unit` and `pnpm test:integration` run one level)
- `pnpm test:toolchain` — run AAA, Docker-only guard, and toolchain-pin smoke checks
- `docker compose run --rm browser-test` — run Chromium-backed accessibility tests in the pinned Playwright image
- `docker compose run --rm e2e` — run hermetic end-to-end journeys in Chromium, Firefox, and WebKit
- `docker compose run --rm e2e-legacy` — run hermetic end-to-end journeys in Chromium 79
- `docker compose run --rm e2e-live` — run live smoke journeys against the published site
- `docker compose run --rm e2e-record` — record sanitized end-to-end fixtures from real services
- `pnpm exec impeccable detect dist` — run the design detector over a build (the unit test runs the full scan)
- `pnpm exec openspec list` — list active changes
- `docker compose up dev` — serve the working tree live on `DEV_PORT` (default 4321)
- `docker compose run --rm test` — run the full test suite in the pinned toolchain
- `docker compose up -d --wait preview` — serve the production-like image on `PREVIEW_PORT` (default 8080)
- `pnpm test:compose` — run the Compose smoke suite (needs Docker; excluded from `pnpm test`)
- `pnpm test:maintenance` — verify requirement coverage and normalized Docker artifact consumers
- `docker compose down --remove-orphans --volumes --rmi local` — remove only this project's Compose resources

The accessibility, end-to-end, live smoke, and fixture-recording levels are excluded from `pnpm test` and run only through Docker Compose. Docker Compose is a development, test, and preview environment only; GitHub Pages remains the host.

The exact Node version is pinned in `.node-version`, the exact Corepack version and integrity are pinned in `scripts/toolchain.env`, and the pnpm version is declared only in `package.json`. Every environment SHALL bootstrap pnpm through `scripts/bootstrap-toolchain.sh`. npm and npx MUST NOT be used, including to install Corepack.

## Security

API keys, tokens, and `.env` files MUST NOT be committed to the repository. Secrets MUST be supplied through environment variables locally and through GitHub Actions secrets in CI. A secret that was committed by mistake MUST be rotated, not merely deleted.
