# Spec Delta

## MODIFIED Requirements

### Requirement: Votes persist per browser
Votes and the vote budget SHALL persist across page reloads and browser sessions using local storage under the key `movieVotes.v1`, with no backend or user account. Vote state saved by the previous vanilla version of the site SHALL be restored unchanged. Background enrichment of a restored movie MUST NOT free, reset, or move its votes, including when enrichment fails.

#### Scenario: Votes survive a reload
- **WHEN** the visitor votes on movies and reloads the page
- **THEN** their votes and the resulting scores are restored

#### Scenario: Votes are per-browser
- **WHEN** a different browser loads the page
- **THEN** it starts with no votes from the first browser

#### Scenario: Votes saved by the previous version are restored
- **WHEN** the page loads with a `movieVotes.v1` value written by the previous version (`{ budget, byId }`) and a matching `shortlistBoard.v1`
- **THEN** the budget and every movie's allocated votes are restored, and the missing-votes pill reflects them from the first paint

#### Scenario: Failed enrichment keeps votes
- **WHEN** a restored ready movie holding votes fails background TMDB enrichment
- **THEN** the movie stays ready, keeps its votes, and the vote total is unchanged

#### Scenario: Invalid stored budget falls back to the default
- **WHEN** the stored budget is not an integer between 1 and 99
- **THEN** the budget falls back to the default of 10 and valid stored allocations are kept within it
