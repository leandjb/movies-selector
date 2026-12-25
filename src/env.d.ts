/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** TMDB v3 API key, inlined at build time. Empty or unset means keyless (IMDb only). */
  readonly PUBLIC_TMDB_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
