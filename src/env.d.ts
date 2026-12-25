/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** TMDB v3 API key (32 hex characters, not the v4 token), inlined at build time. Empty, unset or another shape means keyless (IMDb only). */
  readonly PUBLIC_TMDB_API_KEY?: string;
  /** Misspelling of the variable above, read only to warn about it. */
  readonly PUBLIC_TMBD_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
