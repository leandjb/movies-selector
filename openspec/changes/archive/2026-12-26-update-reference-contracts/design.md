# Design

## Context

The repository currently treats `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, and `README.md` as references for contributors and automation, but those files still contain conflicting assumptions about the old navbar, independent Details page, locale-derived country, emoji use, and empty first visit. See `proposal.md` for motivation and the two delta specs for the behavior this design supports.

## Goals / Non-Goals

**Goals:**

- Establish one current vocabulary before runtime behavior changes begin.
- Keep narrative, machine-readable, and executable repository contracts aligned.
- Define English-only, plain-language, no-emoji UI conventions.
- Record module ordering and test-cleanup constraints without modifying runtime code.
- Make drift visible through automated unit and repository guards.

**Non-Goals:**

- Restyle or change any rendered component in this change.
- Change storage, network, panel, search, or route behavior in this change.
- Rewrite existing source architecture solely to match terminology.
- Remove obsolete tests before replacement coverage exists.
- Localize remote movie metadata; the English-only rule applies to application-authored UI copy.

## Decisions

### Reference hierarchy

`PRODUCT.md` SHALL own product purpose and externally observable capabilities. `DESIGN.md` SHALL own narrative design rules and tokens. `.impeccable/design.json` SHALL mirror the machine-readable components and recipes, while `.impeccable/config.json` SHALL remain the narrow detector-exception register. `AGENTS.md` SHALL point to these sources and define contributor constraints, but it SHALL NOT duplicate token values or product prose.

The alternative of choosing one monolithic document was rejected because current token, detector, and contributor guards rely on separate authoritative files and because duplicated values drift independently.

### Reference-first dependency order

This change SHALL be applied before the UI, network, Details, search, seed, and cleanup changes. Later changes SHALL reference the terminology and route/storage decisions established here instead of redefining them.

The accepted module order is:

1. Update reference contracts.
2. Polish the TV board shell.
3. Coordinate network requests.
4. Complete the Details side panel.
5. Stabilize title search.
6. Seed the prequel trilogy.
7. Prune obsolete tests.

The shell and network changes MAY proceed independently after this change. Details SHALL wait for both; search SHALL wait for network coordination; seed and final cleanup SHALL wait for all behavior changes they validate.

### English plain-language copy

Every application-authored label, status, error, accessible name, dialog, toast, and footer string SHALL be English. Copy SHALL use familiar verbs, short sentences, and a clear recovery action. Technical terms such as `IMDb id`, endpoints, payloads, or stale requests SHALL remain internal unless the proper noun is useful to a visitor.

The alternative of mixed English and Spanish was rejected because it would create inconsistent accessible names, error wording, and test assertions.

### Text-only UI and no application-authored emoji

The approved direction SHALL use text labels and geometric state, not trophies, stars, emoji, or picture fallbacks. The brand SHALL use its wordmark, scores SHALL use text such as `TMDB 8.3`, and missing posters SHALL use a simple text placeholder. Standard functional glyphs such as `+`, `-`, and `Close` remain allowed because they are controls, not decorative emoji.

Remote movie titles SHALL NOT be stripped of legitimate source characters. Automated guards SHALL therefore target application-authored Astro, TypeScript, CSS, and design recipe sources rather than rewriting untrusted metadata.

### Automated synchronization guards

The implementation SHALL extend existing repository tests rather than add a parallel documentation parser. Focused guards SHALL verify:

- Required reference files exist and reference real tracked paths.
- The approved route and product terms appear consistently.
- Narrative and machine-readable design sources include the same new component families.
- Application-authored sources contain no emoji.
- Plain-language copy fixtures remain English and do not expose internal terminology.

The existing `agents-guide` and `design-docs` suites are the preferred extension points. The alternative of manual checklist validation was rejected because the repository forbids human-verification acceptance criteria.

## Risks / Trade-offs

- **[Documentation changes may drift before implementation]** -> The dependency order makes this change the first prerequisite, and later apply phases SHALL update the source pair in the same task as code changes.
- **[Emoji guards may reject source-title text in fixtures]** -> The guard SHALL inspect application-authored markup/style/controller copy, not external API payload values or legacy test fixture titles.
- **[Reference files describe future behavior before code ships]** -> The proposal and tasks SHALL identify the active vs. planned contract, and no existing spec is archived until its applying change is complete.
- **[Updating all references in one pass may create a large diff]** -> The work SHALL be grouped by source role and verified with focused documentation guards before the full suite.
- **[English plain-language rules may become subjective]** -> The design SHALL provide concrete copy examples and automated forbidden-technical-term fixtures for bounded states.

## Migration Plan

1. Add failing guard tests for reference ordering, English plain-language examples, no-emoji authored sources, and synchronized shell/panel terms.
2. Run the focused unit guards and observe the intended failures.
3. Update `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, and `README.md`.
4. Verify focused guards, strict OpenSpec validation, TypeScript checking, and `pnpm test:unit`.
5. Do not apply any runtime behavior in this change.
6. Later changes SHALL migrate one module at a time against the updated references.

Rollback is file-only: if a reference source proves inaccurate, revert only the affected planning/reference update and retain the active specs until a corrected OpenSpec change is approved.

## Open Questions

None. Footer disclaimer wording, seed IDs, and redirect mechanics are implementation details owned by later changes and SHALL be recorded there rather than changing this reference hierarchy.
