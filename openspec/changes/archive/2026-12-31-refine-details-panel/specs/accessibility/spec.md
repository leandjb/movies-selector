# Spec Delta

## REMOVED Requirements

### Requirement: Actionable body controls have spatial navigation
**Reason**: It describes the removed Links tab and jumps from the body straight to the first control. That jump skips long text and the attribution plate.
**Migration**: Use "Details bodies use page reading", which covers Watch and About traversal and keeps Enter activation and the Left, Right, and Back exits.

## ADDED Requirements

### Requirement: Details bodies use page reading
In the Watch and About bodies, Down SHALL focus the next actionable control only when that control is already fully visible inside the body. Otherwise Down SHALL advance the body by about 75% of its visible height. Up SHALL behave symmetrically and SHALL return focus to the active tab at the top. Enter SHALL activate the focused control. Left, Right, and Back SHALL return to the active tab.

#### Scenario: Long About text is read before the trailer
- **WHEN** About shows a thirty-paragraph overview and a trailer, and the visitor presses Down repeatedly from the tab
- **THEN** every part of the overview becomes visible before focus reaches the trailer

#### Scenario: Watch attribution is always shown
- **WHEN** Watch has twelve Streaming and twelve Rent chips at 1280x720 and the visitor presses Down from the last chip
- **THEN** the attribution plate is fully visible and unobscured before focus reaches the source action

#### Scenario: Reading upward returns to the tab
- **WHEN** the visitor presses Up repeatedly from the source action
- **THEN** the body moves upward through the same content and focus returns to the active tab at the top
