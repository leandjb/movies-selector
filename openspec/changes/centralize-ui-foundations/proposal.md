# Proposal

## Why

The planned PC and TV experience introduces more stateful controls, remote input, and external data than the current implementation can safely centralize. Limits, validation, and interaction-controller contracts are currently distributed across modules, and several remote inputs and restored-state collections do not yet have explicit size caps.

## What Changes

- Introduce one strict-TypeScript resource-limit policy for board size, vote totals, query lengths, Gist content, country providers, response sizes, concurrency, retry, timeout, and rendered result counts.
- Set the vote budget range to `1-16` with a default of `4`, preserving one vote per participant as a conceptual rule rather than a tracked identity model.
- Centralize bounded parsing, response reading, storage restoration, and cancellation primitives used by Astro controllers and web components.
- Introduce object-oriented TypeScript controllers for stateful UI concerns while retaining pure functions for deterministic domain logic.
- Require `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, and `.impeccable/design.json` to describe the centralized architecture, limits, D-pad contracts, and automated verification requirements.
- Add resource-exhaustion tests for oversized input, JSON, lists, storage payloads, and stale asynchronous work.
- **BREAKING:** Stored vote budgets above 16 SHALL be migrated explicitly; the planning artifacts MUST define a user-visible migration and trimming policy.

## Capabilities

### New Capabilities
- `resource-limits`: Bounded, validated, and centrally defined limits for input, response, storage, DOM, and network work.

### Modified Capabilities
- `agent-guidelines`: The contributor contract MUST cover English-only artifacts, RFC 2119, TDD, TypeScript/OOP UI controllers, bounded-data rules, and no-human-verification gates.
- `metadata-fetch`: Remote JSON and streaming bodies MUST be size-limited before parsing, while retaining bounded concurrency, retry, and timeout behavior.
- `shortlist-import`: URL, Gist, and stored-input processing MUST obey explicit byte, character, row, and reference limits.
- `voting`: The vote budget SHALL use a 1-16 range, default to 4, and migrate incompatible stored values safely.

## Impact

This change SHALL affect `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `src/lib/`, the board and details controllers, storage parsing, metadata clients, and Vitest unit/integration guard tests. It SHALL NOT change visual layout or add title search and provider availability; later changes MAY depend on the centralized primitives created here.
