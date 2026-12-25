/** Build-time configuration. The TMDB v3 key is public by design (see design D3). */

export interface MetadataConfig {
  tmdbKey: string;
  /** False for keyless builds: TMDB is skipped entirely and IMDb is the only source. */
  tmdbEnabled: boolean;
}

export function readConfig(env: { PUBLIC_TMDB_API_KEY?: string } = import.meta.env): MetadataConfig {
  const tmdbKey = (env.PUBLIC_TMDB_API_KEY ?? "").trim();
  return { tmdbKey, tmdbEnabled: tmdbKey !== "" };
}

export const config: MetadataConfig = readConfig();
