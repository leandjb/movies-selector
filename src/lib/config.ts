/** Build-time configuration. The TMDB v3 key is public by design (see design D3). */

export interface MetadataConfig {
  tmdbKey: string;
  /** False for keyless builds: TMDB is skipped entirely and IMDb is the only source. */
  tmdbEnabled: boolean;
  /** Names a credential problem (wrong shape or misspelled variable); never contains the value. */
  warning?: string;
}

interface ConfigEnv {
  PUBLIC_TMDB_API_KEY?: string;
  /** A common misspelling, detected only to warn about it. */
  PUBLIC_TMBD_API_KEY?: string;
}

/** A TMDB v3 API key is 32 hexadecimal characters. */
const V3_KEY = /^[0-9a-f]{32}$/i;

export function readConfig(env: ConfigEnv = import.meta.env): MetadataConfig {
  const raw = (env.PUBLIC_TMDB_API_KEY ?? "").trim();
  if (V3_KEY.test(raw)) return { tmdbKey: raw, tmdbEnabled: true };
  if (raw !== "") {
    return {
      tmdbKey: "",
      tmdbEnabled: false,
      warning:
        "PUBLIC_TMDB_API_KEY is not a TMDB v3 API key (32 hexadecimal characters); a v4 read-access token is not accepted. TMDB is disabled and IMDb is the only source.",
    };
  }
  if ((env.PUBLIC_TMBD_API_KEY ?? "").trim() !== "") {
    return {
      tmdbKey: "",
      tmdbEnabled: false,
      warning:
        "PUBLIC_TMBD_API_KEY is set but the variable is named PUBLIC_TMDB_API_KEY (check the spelling). TMDB is disabled and IMDb is the only source.",
    };
  }
  return { tmdbKey: "", tmdbEnabled: false };
}

export const config: MetadataConfig = readConfig();

// Logged once, when the module loads on the server (the build, the dev server, Compose logs).
if (config.warning && typeof window === "undefined") console.warn(`[movies-selector] ${config.warning}`);
