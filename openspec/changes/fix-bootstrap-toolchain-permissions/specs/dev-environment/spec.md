# Spec Delta

## ADDED Requirements

### Requirement: Bootstrap installs the pin for unprivileged callers
The bootstrap script SHALL complete successfully for an unprivileged caller when the active Corepack installation is writable, without requiring the caller to pre-elevate. After a successful run, the Corepack resolved through the caller's PATH SHALL report the pinned version.

#### Scenario: Unprivileged caller replaces a writable active installation
- **WHEN** the script runs as an unprivileged user, the PATH-resolved Corepack reports another version, and that installation's location is writable
- **THEN** the script exits zero without requiring the caller to pre-elevate, the verified pin replaces the active installation, and `corepack --version` through the same PATH reports the pinned version

#### Scenario: Active installation is shadowed by a writable tool cache
- **WHEN** a system Corepack of another version sits behind a PATH-first tool-cache Corepack whose installation directory is writable
- **THEN** the script replaces the PATH-resolved installation so no shadowing copy of a different version remains reachable

### Requirement: Bootstrap fails actionably when no location is writable
When neither the active Corepack installation nor the default prefix is writable and no passwordless sudo is available, the bootstrap script SHALL exit non-zero, name the unwritable path and the recovery command, and leave no partial installation.

#### Scenario: No writable installation location
- **WHEN** the script runs as an unprivileged user with a version-mismatched Corepack in a non-writable location and no passwordless sudo
- **THEN** the script exits non-zero, names the unwritable path and the recovery command, and installs nothing

#### Scenario: Failure does not strand a partial install
- **WHEN** the script aborts before the downloaded archive passes its integrity check or before the replacement completes
- **THEN** no partially written Corepack installation remains in any target location
