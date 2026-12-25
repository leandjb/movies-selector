# Design

## Context

The rules agents need are spread across `PRODUCT.md` (product and stack), `DESIGN.md` plus `.impeccable/design.json` and `.impeccable/config.json` (design system and detector ignores), `openspec/` (workflow and specs), and `README.md` (commands, test map). The skills directory `.agents/` exists locally but is ignored by git (`.gitignore`), so CI cannot see it. The current test runner is Jest (ESM, `tests/**/*.test.js`). The migration to Astro and Vitest is a later, separate change.

## Goals / Non-Goals

**Goals:**
- One English entry point (`AGENTS.md`) that points to the sources of truth without copying them.
- A guard test that keeps the guide structurally complete and its references valid.

**Non-Goals:**
- Changing any design token, product rule, or spec content.
- Describing the future Astro/Vitest stack in detail; the migration change updates the guide when that stack ships.
- Adding tool-specific mirrors (`CLAUDE.md`, `.cursorrules`).

## Decisions

### D1: `AGENTS.md` references the impeccable files and does not duplicate them
The guide links `DESIGN.md`, `PRODUCT.md`, and `.impeccable/*` and states the rules for using them (source of truth, no restyle without instruction, detector gate). Token values stay in `DESIGN.md`.
*Alternative*: inline the palette and component recipes. Rejected because two copies drift, and the detector validates `DESIGN.md`, not `AGENTS.md`.

### D2: Fixed section contract, enforced by headings
The guide uses exactly these level-two headings: `Project`, `Reference Files`, `Normative Language`, `Test-Driven Development`, `Design System`, `OpenSpec Workflow`, `Commands`, `Security`. Additional sections MAY follow. A guard test parses `^## ` lines and asserts the set.
*Alternative*: free-form prose. Rejected because it cannot be checked automatically.

### D3: Reference Files is a machine-readable list
The Reference Files section is a Markdown bullet list where each item starts with a backtick-quoted repository-relative path (for example ``- `DESIGN.md` — tokens and components``). The guard test extracts the first backtick span of every bullet in that section and asserts `fs.existsSync`. Local-only paths (`.agents/skills/`) are mentioned in the OpenSpec Workflow prose only, never in Reference Files, because CI checkouts do not contain them.

### D4: Content rules for the TDD section
The section states:
1. Red, green, refactor: write a failing test that encodes the spec scenario, run it and observe the failure, then implement until it passes.
2. Every test body is laid out as Arrange, Act, Assert, with each phase marked by a comment (`// Arrange`, `// Act`, `// Assert`).
3. A task is complete only when an automated command (test, build, linter, detector, accessibility audit) proves it. Human or manual verification steps (visual checks, "open the browser and confirm") MUST NOT appear in tasks or acceptance criteria.
4. Redundant or obsolete tests MUST be removed in the same change that makes them redundant.

### D5: Guard test lives in the current runner
`tests/unit/agents-guide.test.js` runs under the existing Jest configuration so it gates CI immediately. It reads only the filesystem (no network, no DOM). The Astro + Vitest migration ports it to `*.test.ts` under Vitest without changing its assertions.

## Risks / Trade-offs

- [The guide goes stale as the stack changes] → The guard test catches broken references, and the migration change has an explicit task to update the guide's Project and Commands sections.
- [Heading-based checks can be satisfied by an empty section] → The test also asserts the keyword scenarios in the spec (RFC 2119, Arrange/Act/Assert, impeccable files, secrets), which forces real content.
- [`.agents/` is local-only, so agents in CI do not see the skills] → The guide states that the skills are local tooling and names the CLI commands (`pnpm exec openspec ...`) that work everywhere.
