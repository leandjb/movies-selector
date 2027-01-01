# Spec Delta

## MODIFIED Requirements

### Requirement: Clear all erases the board immediately
The visible red Clear all control SHALL open the Erase everything confirmation dialog with initial focus on Cancel. Confirming SHALL remove every movie and allocated vote. Canceling or closing SHALL leave the board unchanged. The application SHALL announce the result and move focus to Add movies when the board becomes empty.

#### Scenario: Clear all erases everything
- **WHEN** the visitor activates Clear all and confirms Erase
- **THEN** all cards and allocated votes are removed, persistence is cleared, and the empty state is shown

#### Scenario: Clear all restores valid focus
- **WHEN** a confirmed Clear all empties the board
- **THEN** focus moves to Add movies rather than remaining on a removed action

#### Scenario: Clear all is inert on an empty board
- **WHEN** the board has no movies
- **THEN** Clear all is disabled and cannot mutate storage

#### Scenario: Clear all asks before erasing
- **WHEN** the visitor activates Clear all on a board with movies
- **THEN** the Erase everything dialog opens with focus on Cancel and nothing is removed yet

#### Scenario: Canceling keeps the board
- **WHEN** the visitor activates Cancel, Close, Escape, or Back in the Erase everything dialog
- **THEN** the dialog closes, every card and vote remains, and focus returns to Clear all
