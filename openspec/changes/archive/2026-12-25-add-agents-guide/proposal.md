# Proposal

## Why

Coding agents that work on this repository have no single entry point telling them how the project is built, which design files are authoritative, or which engineering rules apply. Today that knowledge is scattered across `PRODUCT.md`, `DESIGN.md`, `.impeccable/`, `openspec/`, and the conversation history, so each agent session re-derives it and drifts. Two large changes follow (a Docker Compose environment and the Astro + Vitest migration), and both MUST be executed under the same rules: English, RFC 2119 keywords, test-driven development, and fully automated verification. The rules need to be written down and enforced before that work starts.

## What Changes

- Add a root `AGENTS.md` as the canonical agent guide. It MUST define:
  - project summary and a reference map of the authoritative files (`PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, `openspec/config.yaml`, `openspec/specs/`, `README.md`);
  - normative-language rules (RFC 2119 / RFC 8174 keywords, English-only artifacts);
  - the test-driven workflow (red, green, refactor), the Arrange-Act-Assert test structure, and the ban on human verification steps;
  - the design-system rules derived from the impeccable files (the files are the source of truth; restyling requires an explicit instruction; the impeccable detector and an accessibility audit gate UI changes);
  - the OpenSpec workflow (propose, apply, archive) and the pnpm-only command reference;
  - security rules (no committed secrets, environment variables for keys).
- Add an automated guard test that fails when `AGENTS.md` is missing, lacks a required section, or references a repository path that does not exist.
- Link `AGENTS.md` from `README.md`.

## Capabilities

### New Capabilities

- `agent-guidelines`: The repository contract for automated contributors: the required agent guide, its mandatory sections, and the guarantee that every file it references exists.

### Modified Capabilities

(None.)

## Impact

- **New files**: `AGENTS.md`, `tests/unit/agents-guide.test.js` (Jest, the current runner; the Astro + Vitest migration change ports it to TypeScript and Vitest).
- **Modified files**: `README.md` (one link to `AGENTS.md`).
- **No runtime impact**: the page, its styles, and its scripts are untouched.
- **CI**: the existing `pnpm test` job runs the new guard test with no workflow change.
