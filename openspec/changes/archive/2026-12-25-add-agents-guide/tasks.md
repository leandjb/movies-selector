# Tasks

## 1. Guard test (red)

- [x] 1.1 Create `tests/unit/agents-guide.test.js` (Jest, ESM, Arrange-Act-Assert comments in every test) asserting that `AGENTS.md` exists at the repository root and is non-empty; verify `pnpm test tests/unit/agents-guide.test.js` fails because the file does not exist yet
- [x] 1.2 Add a test asserting the eight mandatory level-two headings (`Project`, `Reference Files`, `Normative Language`, `Test-Driven Development`, `Design System`, `OpenSpec Workflow`, `Commands`, `Security`); on failure the assertion message MUST name the missing heading. Verify the test fails
- [x] 1.3 Add a test that extracts the first backtick-quoted path from every bullet in the `Reference Files` section and asserts each path exists via `fs.existsSync`; on failure the message MUST name the broken path. Verify the test fails
- [x] 1.4 Add content tests per spec: Normative Language contains `RFC 2119`, `RFC 8174`, `MUST`, `SHOULD`, `MAY`; Test-Driven Development contains `Arrange`, `Act`, `Assert`, and a sentence forbidding human/manual verification; Design System mentions `DESIGN.md`, `PRODUCT.md`, `.impeccable/design.json`, `.impeccable/config.json`; Security forbids committed secrets and names environment variables. Verify all content tests fail

## 2. Agent guide (green)

- [x] 2.1 Write `AGENTS.md` with the `Project` section (one-paragraph summary pointing to `PRODUCT.md`, current stack, package manager pnpm) and the `Reference Files` bullet list (`PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`, `.impeccable/config.json`, `openspec/config.yaml`, `openspec/specs/`, `README.md`, `src/`, `tests/`, `.github/workflows/`) per design D3; verify the existence and reference tests from 1.1 and 1.3 pass
- [x] 2.2 Write the `Normative Language` section (RFC 2119 / RFC 8174 keywords in their normative sense in specs, designs, and tasks; English for all code, comments, docs, specs, and commit messages); verify its content test passes
- [x] 2.3 Write the `Test-Driven Development` section with the four rules from design D4 (red-green-refactor, Arrange-Act-Assert with phase comments, automated-only verification with no human or manual steps, removal of redundant/obsolete tests); verify its content test passes
- [x] 2.4 Write the `Design System` section per design D1: the four impeccable/product files are the source of truth, no restyle without an explicit instruction, WCAG 2.2 AA contrast, `pnpm exec impeccable detect` and the automated accessibility audit MUST pass before a UI change is complete, and token changes MUST update `DESIGN.md` and `.impeccable/design.json` together; verify its content test passes
- [x] 2.5 Write the `OpenSpec Workflow` section (propose → apply → archive, `pnpm exec openspec validate --strict` before apply, skills live in the local-only `.agents/skills/` directory) and the `Commands` section (`pnpm install`, `pnpm test`, `pnpm exec impeccable detect index.html styles.css`, `pnpm exec openspec list`); verify every listed command exits with code 0 when run from the repository root
- [x] 2.6 Write the `Security` section (no committed API keys, tokens, or `.env` files; secrets supplied through environment variables locally and GitHub Actions secrets in CI); verify its content test passes and `pnpm test tests/unit/agents-guide.test.js` is fully green

## 3. Integration

- [x] 3.1 Add a link to `AGENTS.md` in the introduction of `README.md` and verify `grep -n "AGENTS.md" README.md` returns a match
- [x] 3.2 Run `pnpm test` and verify the full suite passes, then run `pnpm exec openspec validate add-agents-guide --strict` and verify it reports the change as valid
