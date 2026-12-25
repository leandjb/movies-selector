# tmdb-credentials Specification

## Purpose

Makes the TMDB credential hard to get wrong: it defines which credential shape the build accepts, how a wrong one is reported, and where each environment supplies it without committing a secret.

## Requirements

### Requirement: Only a TMDB v3 API key enables TMDB
The build SHALL enable TMDB only when `PUBLIC_TMDB_API_KEY` holds a value shaped like a TMDB v3 API key (32 hexadecimal characters, surrounding whitespace ignored). Any other value, including a v4 read-access token (a dotted JWT starting with `eyJ`), SHALL leave the build keyless and MUST NOT be sent to TMDB.

#### Scenario: v3 key enables TMDB
- **WHEN** the variable holds a 32-character hexadecimal value, with or without surrounding whitespace
- **THEN** the configuration is TMDB-enabled with the trimmed key

#### Scenario: v4 token leaves the build keyless
- **WHEN** the variable holds a value that starts with `eyJ` and contains dots
- **THEN** the configuration is keyless and the value is not used in any request

#### Scenario: Blank or unset stays keyless
- **WHEN** the variable is unset or blank
- **THEN** the configuration is keyless without any warning

### Requirement: A wrong credential is reported by name
When the variable holds a non-empty value that is not a v3 key, or when the misspelled variable `PUBLIC_TMBD_API_KEY` is set, the build SHALL log one warning that names the problem (wrong shape, or misspelled name) and the expected variable name. The warning MUST NOT contain the credential value.

#### Scenario: Wrong shape warns without leaking the value
- **WHEN** the variable holds a v4 token
- **THEN** one warning states that a v3 API key is expected and the warning text does not contain the token

#### Scenario: Misspelled name warns
- **WHEN** `PUBLIC_TMBD_API_KEY` is set and `PUBLIC_TMDB_API_KEY` is not
- **THEN** one warning names the correct variable and the build is keyless

### Requirement: The credential is supplied per environment without being committed
The credential SHALL be supplied as `PUBLIC_TMDB_API_KEY` from an untracked `.env` file for local and Docker development, and from the `TMDB_API_KEY` GitHub Actions repository secret for the production build. `README.md` and `.env.example` SHALL document each place, and `.env` MUST stay ignored by git and by Docker build contexts.

#### Scenario: Documentation names every place
- **WHEN** the suite reads `README.md` and `.env.example`
- **THEN** they name `PUBLIC_TMDB_API_KEY`, the `.env` file, the `dev` Compose service, and the `TMDB_API_KEY` secret, and say the v3 key is the one to use

#### Scenario: CI maps the secret to the variable
- **WHEN** the suite reads the production build job of the workflow
- **THEN** it sets `PUBLIC_TMDB_API_KEY` from `secrets.TMDB_API_KEY` and no other job receives the secret

#### Scenario: Env files stay out of git and images
- **WHEN** the suite checks the ignore files
- **THEN** both `.gitignore` and `.dockerignore` exclude `.env`

### Requirement: Keyless configuration keeps IMDb hydration available
A blank, unset, malformed, or unsupported TMDB credential SHALL disable TMDB and preserve IMDb fallback hydration through the CORS-readable transport. A keyless build MUST NOT issue a TMDB request and MUST NOT use a credential value in an IMDb fallback request.

#### Scenario: Blank key uses IMDb transport only
- **WHEN** `PUBLIC_TMDB_API_KEY` is blank or unset and a valid IMDb link is added
- **THEN** the application makes no TMDB request and hydrates through the fixed IMDb CORS transport

#### Scenario: Malformed key uses IMDb transport only
- **WHEN** `PUBLIC_TMDB_API_KEY` is not a supported v3 key and a valid IMDb link is added
- **THEN** the application reports the existing credential problem without leaking the value and uses only the fixed IMDb CORS transport

#### Scenario: Credential is never forwarded to the fallback
- **WHEN** a keyless or malformed-credential build uses the IMDb fallback
- **THEN** the transport URL and request headers do not contain the TMDB credential value
