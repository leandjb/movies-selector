# Spec Delta

## ADDED Requirements

### Requirement: Modal Close is named, visible, and top-right
Every modal or dialog SHALL expose a visible `x` Close control in the top-right corner with an accessible `Close ...` name, a shared hit target, and a complete focus indicator.

#### Scenario: Close is activated
- **WHEN** a keyboard or D-pad visitor activates the Close control
- **THEN** the surface closes, pending work is canceled, and focus returns to the declared trigger

#### Scenario: Close geometry is compared
- **WHEN** Add, winner, and clear-all dialogs are rendered at supported viewports
- **THEN** their Close controls use the same relative top and right inset, size, radius, and focus geometry

### Requirement: Add routes preserve key-driven cancellation
Removing visible Back controls SHALL NOT remove Escape or Back cancellation behavior, and SHALL NOT leave focus in hidden route content.

#### Scenario: A route is canceled
- **WHEN** Escape or Back fires while a subroute or async route is active
- **THEN** hidden controls are removed from the focus path, pending work is invalidated, and focus moves to a visible target
