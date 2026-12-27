# Spec Delta

## ADDED Requirements

### Requirement: Import inputs are bounded
Direct-link and Gist reference inputs SHALL be rejected before parsing when they exceed the configured character limit. Gist text SHALL be rejected before line parsing when it exceeds 64 KiB, and a single submission SHALL process no more than the configured number of title references.

#### Scenario: Direct link input exceeds the limit
- **WHEN** a visitor submits more than 2,048 characters in the direct-link input
- **THEN** no reference parser or network request runs and the board remains unchanged

#### Scenario: Gist file exceeds the limit
- **WHEN** a selected Gist text file is larger than 64 KiB
- **THEN** no links from that file are imported and an explicit size error is shown

#### Scenario: Excess references are bounded
- **WHEN** accepted text contains more references than the configured parsing cap
- **THEN** only the bounded extraction work is performed and skipped excess is reported without creating unbounded work

### Requirement: Gist discovery is paginated and bounded
The username Gist list SHALL render at most 20 rows per page and SHALL cache no more than the configured summary ceiling. The application MUST NOT create one DOM row for every remote result returned in a large response.

#### Scenario: More than one Gist page exists
- **WHEN** a valid username has more importable Gists than one page limit
- **THEN** only 20 rows are rendered and D-pad or keyboard navigation can reach the next page

#### Scenario: Remote list is oversized
- **WHEN** the remote Gist list exceeds the cache summary ceiling
- **THEN** excess summaries remain unmaterialized and the list reports bounded pagination

### Requirement: Stored shortlist state is bounded before restoration
Board restoration SHALL validate IDs and field types, cap restored entries to nine, and cap string lengths before saving, hydrating, or rendering restored movies.

#### Scenario: Stored board is oversized
- **WHEN** local storage contains more than nine board entries
- **THEN** only the first nine valid entries are restored and no hydration request is queued for excess entries

#### Scenario: Stored strings are oversized
- **WHEN** a stored title or poster URL exceeds the configured string limit
- **THEN** the invalid field is dropped while the otherwise valid card remains safely restorable
