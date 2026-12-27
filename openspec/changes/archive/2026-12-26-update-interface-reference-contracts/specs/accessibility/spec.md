# Spec Delta

## ADDED Requirements

### Requirement: Focus indicators remain complete on all four sides
Every interactive focus surface SHALL expose a complete visible indicator on its top, right, bottom, and left boundaries, including controls at the edges of scroll, overflow, modal, dialog, carousel, list, and side-panel containers.

#### Scenario: Four focus edges are visible
- **WHEN** browser automation focuses each control kind at desktop and Mobile landscape viewports
- **THEN** pixel or geometry checks prove all four focus edges remain visible and meet the 3:1 non-text contrast threshold

### Requirement: Every TV focus surface proves D-pad navigation
Each TV focus surface SHALL be covered by automated browser or jsdom evidence for Enter activation, directional navigation, Escape/Back cancellation, focus return, and visible focus.

#### Scenario: A focus surface is navigated without a pointer
- **WHEN** a keyboard or D-pad-only test enters, traverses, activates, and leaves the surface
- **THEN** the test observes the declared focus destination and visible focus at every transition

### Requirement: Browser accessibility evidence runs in the pinned image
Chromium accessibility, geometry, smoke, and end-to-end tests SHALL run inside `mcr.microsoft.com/playwright:v1.66.0-noble` and SHALL NOT depend on a browser binary installed on the host or WSL.

#### Scenario: The browser suite runs in a container
- **WHEN** the repository's browser-test command starts
- **THEN** Chromium is provided by the pinned Playwright image and the host requires no Playwright browser install
