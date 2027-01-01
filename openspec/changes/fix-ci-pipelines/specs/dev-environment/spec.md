## ADDED Requirements

### Requirement: Bootstrap runs unprivileged over a writable active Corepack
When the Corepack resolved through the caller's PATH reports a version other than the pin, the bootstrap script SHALL replace that installation's package directory in place with the SHA-512-verified pinned release when the directory's parent is writable. After a successful run, `corepack --version` resolved through the same PATH SHALL report the pinned version. The script MUST NOT require privileged writes or PATH changes in that case.

#### Scenario: Shadowed active Corepack is replaced without privilege
- **WHEN** the script runs as an unprivileged user and the PATH-first `corepack` is an unpinned version installed as a package under a writable directory
- **THEN** the script exits 0
- **AND** that package directory holds the verified pinned release
- **AND** `corepack --version` resolved through the same PATH reports the pinned version

#### Scenario: Activation follows a fresh install
- **WHEN** the script replaces or installs Corepack
- **THEN** it runs `corepack enable` and `corepack prepare --activate` from the pinned installation

#### Scenario: Failure before the swap leaves the previous installation intact
- **WHEN** the archive download or integrity check fails
- **THEN** the previously active installation is unchanged

### Requirement: Bootstrap fails clearly when no install location is writable
When neither the active installation, the default prefix, nor non-interactive `sudo -n` can be written, the bootstrap script SHALL exit non-zero with a message that names the unwritable path and the recovery command. It MUST NOT leave a partial installation and MUST NOT prompt for a password.

#### Scenario: Nothing is writable
- **WHEN** the active installation and the default prefix are unwritable and `sudo -n` fails
- **THEN** the script exits non-zero
- **AND** its error output names the unwritable path
- **AND** no Corepack files exist in any target location

#### Scenario: Active path has no package layout
- **WHEN** the PATH-resolved `corepack` is not laid out as a package containing `dist/corepack.js` and cannot be relinked
- **THEN** the script exits non-zero instead of reporting success while PATH still resolves another version

### Requirement: CI host jobs reach their test commands
On a standard GitHub-hosted Ubuntu runner with the pinned Node.js, the `toolchain-smoke`, `unit-integration`, and `compose` jobs SHALL complete the bootstrap step and run their test commands.

#### Scenario: Bootstrap step passes on the runner
- **WHEN** a push triggers the CI workflow
- **THEN** the bootstrap step of each host job exits 0
- **AND** each job reaches the test command that follows it

#### Scenario: Main deploys after green CI
- **WHEN** a push to `main` passes every test job
- **THEN** the `build` and `deploy` jobs run
