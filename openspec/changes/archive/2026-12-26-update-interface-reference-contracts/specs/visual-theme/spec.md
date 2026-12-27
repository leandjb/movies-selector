# Spec Delta

## ADDED Requirements

### Requirement: Controls use a squircle-inspired shared shape
Interactive controls and their parent component recipes SHALL use one smoother, squircle-inspired radius progression with equal geometry on every side. Browsers without native corner-shape support SHALL use the documented rounded fallback.

#### Scenario: A supported browser renders enhanced corners
- **WHEN** a supported browser renders a button, input, modal, dialog, vote-budget control, readiness control, provider chip, or Details surface
- **THEN** the shared corner recipe produces smooth rounded corners with no asymmetric edges

#### Scenario: A fallback browser renders controls
- **WHEN** a browser lacks native squircle corner support
- **THEN** it SHALL render the approved border-radius fallback without layout or focus loss

### Requirement: Focus geometry is shared by all component recipes
The design system SHALL define one focus recipe with a solid visible indicator, a contrasting separation layer, and reserved focus gutter. Scroll containers and clipping ancestors SHALL preserve all four sides of the indicator.

#### Scenario: Focus remains complete inside a clipped surface
- **WHEN** a focused control is the first, last, or edge-aligned item inside a scroll or overflow container
- **THEN** all four sides of its focus indicator remain visible

### Requirement: Board shell is footerless
The board SHALL NOT render a visible footer. Source, author, and copyright information SHALL be represented in `<head>` metadata or structured data without adding another visible content pane.

#### Scenario: Board renders without a footer
- **WHEN** the built board page is inspected
- **THEN** it contains no `footer` element and the required product attribution remains represented in document metadata
