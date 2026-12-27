# Responsive board shell red findings

## Measured discrepancy

- The unit geometry assertion found no `--shell-width` contract.
- The DOM contract found no budget controls in the top bar and found the old `#budget-modal`.
- The integration coverage found `#add-movies` enabled after nine cards.
- The browser geometry coverage found the same missing 9/9 Add disabled state.

## Target assertions

- The top bar and bottom rail SHALL share one max-width and a `1fr / 2fr / 1fr` three-region grid.
- The rail SHALL remain one row at PC, TV ultrawide, and Mobile landscape widths.
- The document SHALL not gain horizontal overflow.
- Vote budget Fewer and More controls SHALL live in the top bar and SHALL not open `#budget-modal`.
- `#add-movies` SHALL remain enabled below nine cards and SHALL be disabled at 9/9.
