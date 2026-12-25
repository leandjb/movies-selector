# Spec Delta

## ADDED Requirements

### Requirement: Keyless configuration keeps IMDb hydration available
A blank, unset, malformed, or unsupported TMDB credential SHALL disable TMDB and
preserve IMDb fallback hydration through the CORS-readable transport. A keyless
build MUST NOT issue a TMDB request and MUST NOT use a credential value in an IMDb
fallback request.

#### Scenario: Blank key uses IMDb transport only
- **WHEN** `PUBLIC_TMDB_API_KEY` is blank or unset and a valid IMDb link is added
- **THEN** the application makes no TMDB request and hydrates through the fixed IMDb CORS transport

#### Scenario: Malformed key uses IMDb transport only
- **WHEN** `PUBLIC_TMDB_API_KEY` is not a supported v3 key and a valid IMDb link is added
- **THEN** the application reports the existing credential problem without leaking the value and uses only the fixed IMDb CORS transport

#### Scenario: Credential is never forwarded to the fallback
- **WHEN** a keyless or malformed-credential build uses the IMDb fallback
- **THEN** the transport URL and request headers do not contain the TMDB credential value
