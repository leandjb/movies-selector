# accessibility Specification

## Purpose

Defines the site's WCAG 2.2 AA conformance contract and how it is proven automatically on every change, including contrast over gradient and glass backgrounds that rule-based auditors cannot compute.

## Requirements

### Requirement: Pages pass an axe-core audit
Every page state in the audit matrix (empty board, populated board, board with loading and failed cards, open winner modal, open clear-all modal, visible toast, details page loaded, details page failed) MUST produce zero axe-core violations for the WCAG 2.0, 2.1, and 2.2 A and AA rule tags, in a real browser, at a desktop and a mobile viewport.

#### Scenario: Audit matrix is clean
- **WHEN** the automated accessibility suite audits every state in the matrix at both viewports
- **THEN** axe-core reports zero violations for every state

### Requirement: Contrast is proven over gradient and glass backgrounds
For every text element that axe-core reports as incomplete for color contrast, the suite MUST measure the contrast against the rendered background pixels behind the element and MUST fail when the measured contrast is below 4.5:1 for normal text or 3:1 for large text. Non-text UI component boundaries and focus indicators MUST meet 3:1.

#### Scenario: Incomplete contrast is measured
- **WHEN** axe-core marks a text node's contrast as incomplete because of a gradient or backdrop filter
- **THEN** the suite samples the rendered background behind that node and asserts the AA threshold

#### Scenario: Low contrast fails the suite
- **WHEN** a text element over a glass pane renders below its AA threshold
- **THEN** the accessibility suite fails and names the element and its measured ratio

### Requirement: Design tokens meet contrast at the extremes
Every text color token SHALL reach at least 4.5:1, and every accent fill paired with its ink at least 4.5:1, when composited over the lightest and the darkest gradient stops through the minimum pane tint.

#### Scenario: Token pairs pass at both gradient extremes
- **WHEN** the unit suite composites each text token over the top and bottom gradient stops through the minimum pane tint
- **THEN** every computed ratio meets its threshold

### Requirement: Every interactive control is keyboard operable
Every interactive control SHALL be reachable and operable by keyboard alone, with a visible focus indicator. Modals SHALL trap focus while open, close on Escape, and return focus to their trigger.

#### Scenario: Keyboard-only voting and reveal
- **WHEN** the voting and reveal flow is driven with keyboard events only
- **THEN** votes are allocated, the winner modal opens, Escape closes it, and focus returns to the reveal control

### Requirement: User motion and transparency preferences are honored
When the user prefers reduced motion, entrance and celebration animations SHALL be disabled. When the user prefers reduced transparency, panes SHALL use the opaque fallback fill.

#### Scenario: Reduced motion disables animation
- **WHEN** the page renders with `prefers-reduced-motion: reduce`
- **THEN** cards, toasts, and the winner celebration have no running animations

#### Scenario: Reduced transparency uses opaque panes
- **WHEN** the page renders with `prefers-reduced-transparency: reduce`
- **THEN** every pane has an opaque background and no backdrop filter
