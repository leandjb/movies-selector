# Spec Delta

## ADDED Requirements

### Requirement: Add choice lists are spatially navigable
The Add dialog's visible main and Advanced choice lists SHALL support Up and Down focus movement without changing focus out of the dialog. Enter SHALL activate only the focused choice, and arrow keys SHALL not wrap past the first or last visible choice.

#### Scenario: Main choices move with D-pad
- **WHEN** a visitor opens Add movies and presses Down from Search by title
- **THEN** Advanced imports receives focus without activating it
- **AND** pressing Enter then opens the Advanced route list

#### Scenario: Main choice boundaries do not wrap
- **WHEN** the first or last main choice is focused and the visitor presses beyond that edge
- **THEN** focus remains on that boundary choice

#### Scenario: Advanced routes move in visual order
- **WHEN** the Advanced route list is visible and the visitor presses Down or Up
- **THEN** focus moves between direct link, GitHub username, and Gist reference choices in rendered order
- **AND** Enter activates only the focused route
