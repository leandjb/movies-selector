# Proposal

## Why

The Add movies dialog currently exposes search, Gist, and direct-link entry points as three unrelated choices, with repeated labels and inconsistent back navigation. A two-level flow SHALL make the common title-search action immediate while preserving advanced imports behind one predictable branch.

## What Changes

- The first Add movies screen SHALL offer exactly two primary choices: `Search by title` and `Advanced imports`.
- `Search by title` SHALL keep the existing TMDB search pipeline, result selection, Add action, and stale-request behavior.
- `Advanced imports` SHALL expose three separate routes: `Paste an IMDb or TMDB link`, `Import from GitHub username`, and `Import from a Gist URL or ID`.
- A GitHub username SHALL open a selectable Gist list; a Gist URL or ID SHALL load that Gist directly.
- All advanced flows SHALL reuse the existing bounded add/import pipeline, duplicate checks, nine-card limit, summaries, and recovery states.
- Back SHALL move up one dialog level; Close or Escape SHALL close the Add movies dialog and restore focus to its trigger.
- Search and advanced forms SHALL use short plain-English labels, fixed Close placement, bounded internal scrolling, and icon-plus-label or icon-only treatment according to viewport width.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `shortlist-import`: Reorganize entry points into Search and Advanced imports without changing accepted inputs, limits, persistence, deduplication, or error semantics.
- `accessibility`: Define keyboard, D-pad, Escape, Back, focus return, and bounded-scroll behavior for the new dialog hierarchy.
- `visual-theme`: Define the Add dialog's two-level composition, compact copy, control order, and responsive layout.

## Impact

- `src/components/AddModal.astro`, `AddLinkForm.astro`, `GistImport.astro`, and related title-search markup.
- `src/scripts/board-dialog.ts`, Add-related coordination in `board-page.ts`, title-search rendering, and Gist picklist focus.
- Add-dialog styles, responsive control recipes, and design documentation.
- Unit, integration, and Chromium accessibility suites for every choice, back transition, focus return, loading, empty, duplicate, full-board, and failure state.
