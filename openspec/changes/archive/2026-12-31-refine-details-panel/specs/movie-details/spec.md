# Spec Delta

## ADDED Requirements

### Requirement: Details header keeps a fixed layout
The Details header SHALL place the Watch and About tabs and the Close control on one row, with Close at the right edge, and SHALL render the title below that row in exactly two reserved lines that end longer titles with an ellipsis. Switching titles SHALL NOT move the tabs, the Close control, or the body.

#### Scenario: Short and long titles share geometry
- **WHEN** Details switches from "Up" to "Harry Potter and the Philosopher's Stone (Extended)" at the narrowest supported panel width
- **THEN** the tabs, Close control, and body top keep their positions within one pixel

#### Scenario: The full title stays available
- **WHEN** a title is truncated in the header
- **THEN** the panel's accessible name and the first line of About contain the complete title
