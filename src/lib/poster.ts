/** Placeholder shown when a poster is missing or fails to load. Colors mirror the theme tokens. */
export const POSTER_FALLBACK =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600">` +
      `<rect width="400" height="600" fill="#3b1606"/>` +
      `<rect x="22" y="22" width="356" height="556" rx="12" fill="none" stroke="rgba(255,237,213,0.45)" stroke-width="2"/>` +
      `<text x="200" y="252" text-anchor="middle" font-family="sans-serif" font-size="56" fill="#ffc857">★</text>` +
      `<text x="200" y="430" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#fff7ed" letter-spacing="4">NO POSTER</text>` +
      `<text x="200" y="462" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#fed7aa">the print hasn't arrived yet</text>` +
      `</svg>`,
  );
