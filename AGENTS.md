# Agent Guide

This file is the entry point for automated contributors. It points to the sources of truth and states the rules that apply to every change. It does not copy those sources.

## Project

The Shortlist is a single-page movie-night voting board: visitors paste IMDb links, set a vote budget, vote in private, and reveal the winner. `PRODUCT.md` is the authority on what the product is and what it must do. The current stack is an Astro static site written in strict TypeScript (no UI framework, no backend), tested with Vitest at three levels (unit, integration, accessibility) and deployed to GitHub Pages. Movie data comes from TMDB first and IMDb as the direct fallback. The package manager is pnpm; npm and npx MUST NOT be used.

## Reference Files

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
2. Every test body MUST be laid out as Arrange, Act, Assert, with each phase marked by a comment (`// Arrange`, `// Act`, `// Assert`).
3. A task is complete only when an automated command (test, build, linter, detector, accessibility audit) proves it. Tasks and acceptance criteria MUST NOT depend on human or manual verification steps, such as visual checks or "open the browser and confirm".
4. Redundant or obsolete tests MUST be removed in the same change that makes them redundant.

## Design System

- `DESIGN.md`, `PRODUCT.md`, `.impeccable/design.json`, and `.impeccable/config.json` are the source of truth for the product's look and feel. Read them before touching UI; token values live there and MUST NOT be copied into this file.
- Restyling MUST NOT happen without an explicit instruction. Fixing a defect or adding a feature MUST reuse the existing tokens and components.
- Text and interactive states MUST meet WCAG 2.2 AA contrast.
- The impeccable detector (checked over the built site by `tests/unit/impeccable-detect.test.ts`) and the automated accessibility audit (`pnpm test:a11y`) MUST pass before a UI change is complete.
- A token change MUST update `DESIGN.md` and `.impeccable/design.json` together.
- New entries in `.impeccable/config.json` MUST carry a recorded reason.

## OpenSpec Workflow

Changes follow propose, apply, archive. A change lives in `openspec/changes/<name>/` with a proposal, design, spec deltas, and tasks. `pnpm exec openspec validate <name> --strict` MUST pass before the change is applied. Apply works through the tasks in order, ticking each one only when an automated command proves it. Archive moves the finished change into the specs. The OpenSpec skills live in the local-only `.agents/skills/` directory, which git ignores; the `pnpm exec openspec` CLI works everywhere, including CI.

## Commands

Use pnpm only. Run all commands from the repository root.

- `pnpm install` — install dependencies
- `pnpm dev` — serve the site with the Astro dev server on port 4321
- `pnpm build` — build the static site into `dist/`
- `pnpm exec astro check` — type-check the site
- `pnpm test` — run the unit, integration, and accessibility levels (`pnpm test:unit`, `pnpm test:integration`, `pnpm test:a11y` run one level)
- `pnpm exec impeccable detect dist` — run the design detector over a build (the unit test runs the full scan)
- `pnpm exec openspec list` — list active changes
- `docker compose up dev` — serve the working tree live on `DEV_PORT` (default 4321)
- `docker compose run --rm test` — run the full test suite in the pinned toolchain
- `docker compose up -d --wait preview` — serve the production-like image on `PREVIEW_PORT` (default 8080)
- `pnpm test:compose` — run the Compose smoke suite (needs Docker; excluded from `pnpm test`)

Docker Compose is a development, test, and preview environment only; GitHub Pages remains the host.

## Security

API keys, tokens, and `.env` files MUST NOT be committed to the repository. Secrets MUST be supplied through environment variables locally and through GitHub Actions secrets in CI. A secret that was committed by mistake MUST be rotated, not merely deleted.
