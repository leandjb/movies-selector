/** Placeholder shown when a poster is missing or fails to load. Colors mirror the theme tokens. */
export const POSTER_FALLBACK =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600">` +
      `<rect width="400" height="600" fill="#3b1606"/>` +
      `<rect x="22" y="22" width="356" height="556" rx="12" fill="none" stroke="rgba(255,237,213,0.45)" stroke-width="2"/>` +
      `<rect x="168" y="220" width="64" height="64" rx="8" fill="none" stroke="#ffc857" stroke-width="3"/>` +
      `<text x="200" y="430" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#fff7ed" letter-spacing="4">NO POSTER</text>` +
      `<text x="200" y="462" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#fed7aa">the print hasn't arrived yet</text>` +
      `</svg>`,
  );

const TMDB_IMAGE = "https://image.tmdb.org/t/p";

/** Builds TMDB card poster variants from a poster URL or a TMDB poster path. */
export function tmdbPosterSrcset(posterUrl: string): string | null {
  const match = /^https:\/\/image\.tmdb\.org\/t\/p\/w(?:500|780|1280|original)(\/[^?#]+)$/.exec(posterUrl);
  if (match) {
    const path = match[1];
    return `${TMDB_IMAGE}/w500${path} 500w, ${TMDB_IMAGE}/w780${path} 780w`;
  }
  if (/^\/[^?#]+$/.test(posterUrl)) {
    return `${TMDB_IMAGE}/w500${posterUrl} 500w, ${TMDB_IMAGE}/w780${posterUrl} 780w`;
  }
  return null;
}

export const tmdbPosterVariants = tmdbPosterSrcset;

export function posterPixelSizes(cardWidth: number | undefined): string {
  const width = typeof cardWidth === "number" && Number.isFinite(cardWidth) && cardWidth > 0
    ? Math.round(cardWidth)
    : 498;
  return `${width}px`;
}
