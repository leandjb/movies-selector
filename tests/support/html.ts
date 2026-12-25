/** Every `href` and `src` attribute value in an HTML document. */
export const urlsIn = (html: string): string[] =>
  [...html.matchAll(/\s(?:href|src)=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? "");

/** Root-absolute internal URLs that do not start with `base` (they would point at the domain root on Pages). */
export const outsideBase = (html: string, base: string): string[] =>
  urlsIn(html).filter((url) => url.startsWith("/") && !url.startsWith("//") && !url.startsWith(base));
