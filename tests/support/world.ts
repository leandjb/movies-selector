/*
 * The network double shared by the integration suite (MSW) and the a11y suite (Playwright routes):
 * TMDB, IMDb's suggestion endpoint, and the GitHub gists API. Tests describe the world by filling `world`;
 * `respond` turns a request URL into the answer the real service would give.
 */

export interface TmdbEntry {
  tmdbId: number;
  mediaType: "movie" | "tv";
  title: string;
  year: number;
  posterPath?: string | null;
  /** Vote average; defaults to 7.84 with 100 votes. */
  rating?: number;
  votes?: number;
  details?: {
    overview?: string;
    genres?: string[];
    runtime?: number;
    backdropPath?: string | null;
    cast?: Array<{ name: string; character?: string }>;
    trailerKey?: string | null;
  };
}

export interface ImdbEntry {
  title: string;
  year?: number;
  poster?: string | null;
}

export interface GistFile {
  filename: string;
  type?: string;
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

export interface GistPayload {
  files: Record<string, GistFile>;
  history?: Array<{ version: string }>;
}

export type Failure = { status: number; headers?: Record<string, string> };
const isFailure = (v: unknown): v is Failure => typeof v === "object" && v !== null && "status" in v;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export interface Reply {
  status: number;
  json?: unknown;
  text?: string;
  headers?: Record<string, string>;
}

export function prequelFixtures(): void {
  world.tmdb.set("tt0120915", {
    tmdbId: 1893,
    mediaType: "movie",
    title: "Episode I",
    year: 1999,
    rating: 6.5,
    details: {
      overview: "Deterministic Episode I fixture.",
      genres: ["Science Fiction"],
      runtime: 136,
      cast: [{ name: "Fixture Actor", character: "Fixture Character" }],
    },
  });
  world.tmdb.set("tt0121765", {
    tmdbId: 1894,
    mediaType: "movie",
    title: "Episode II",
    year: 2002,
    rating: 6.5,
    details: {
      overview: "Deterministic Episode II fixture.",
      genres: ["Science Fiction"],
      runtime: 142,
      cast: [{ name: "Fixture Actor", character: "Fixture Character" }],
    },
  });
  world.tmdb.set("tt0121766", {
    tmdbId: 1895,
    mediaType: "movie",
    title: "Episode III",
    year: 2005,
    rating: 7.5,
    details: {
      overview: "Deterministic Episode III fixture.",
      genres: ["Science Fiction"],
      runtime: 140,
      cast: [{ name: "Fixture Actor", character: "Fixture Character" }],
    },
  });
  world.imdb.set("tt0120915", { title: "Episode I", year: 1999 });
  world.imdb.set("tt0121765", { title: "Episode II", year: 2002 });
  world.imdb.set("tt0121766", { title: "Episode III", year: 2005 });
  world.regions.set("regions", {
    results: [
      { iso_3166_1: "AR", english_name: "Argentina" },
      { iso_3166_1: "CO", english_name: "Colombia" },
      { iso_3166_1: "ES", english_name: "Spain" },
      { iso_3166_1: "MX", english_name: "Mexico" },
      { iso_3166_1: "RU", english_name: "Russia" },
    ],
  });
  world.providers.set("movie-1893", {
    CO: { flatrate: [{ provider_id: 1893, provider_name: "Fixture Stream" }], rent: [] },
    MX: { flatrate: [], rent: [{ provider_id: 2893, provider_name: "Fixture Rent" }] },
    ES: { flatrate: [{ provider_id: 1893, provider_name: "Fixture Stream" }], rent: [] },
    RU: { flatrate: [], rent: [{ provider_id: 2893, provider_name: "Fixture Rent" }] },
    AR: { flatrate: [{ provider_id: 1893, provider_name: "Fixture Stream" }], rent: [] },
  });
  world.providers.set("movie-1894", {
    CO: { flatrate: [{ provider_id: 1894, provider_name: "Fixture Stream" }], rent: [] },
    MX: { flatrate: [{ provider_id: 1894, provider_name: "Fixture Stream" }], rent: [] },
    ES: { flatrate: [], rent: [{ provider_id: 2894, provider_name: "Fixture Rent" }] },
    RU: { flatrate: [{ provider_id: 1894, provider_name: "Fixture Stream" }], rent: [] },
    AR: { flatrate: [], rent: [{ provider_id: 2894, provider_name: "Fixture Rent" }] },
  });
  world.providers.set("movie-1895", {
    CO: { flatrate: [], rent: [{ provider_id: 2895, provider_name: "Fixture Rent" }] },
    MX: { flatrate: [{ provider_id: 1895, provider_name: "Fixture Stream" }], rent: [] },
    ES: { flatrate: [{ provider_id: 1895, provider_name: "Fixture Stream" }], rent: [] },
    RU: { flatrate: [], rent: [{ provider_id: 2895, provider_name: "Fixture Rent" }] },
    AR: { flatrate: [{ provider_id: 1895, provider_name: "Fixture Stream" }], rent: [] },
  });
}

export const world = {
  tmdb: new Map<string, TmdbEntry | Failure>(),
  regions: new Map<string, unknown | Failure>(),
  providers: new Map<string, unknown | Failure>(),
  search: new Map<string, Array<TmdbEntry> | Failure>(),
  imdb: new Map<string, ImdbEntry | Failure>(),
  gists: new Map<string, GistPayload | Failure>(),
  users: new Map<string, Array<Record<string, unknown>> | Failure>(),
  /** `external_ids` answers keyed `movie-278` / `tv-1396`: an IMDb id, `null` (none), or a failure. Unset keys derive from `tmdb`. */
  externalIds: new Map<string, string | null | Failure>(),
  raw: new Map<string, string>(),
  requests: [] as URL[],
  reset(): void {
    this.tmdb.clear();
    this.regions.clear();
    this.providers.clear();
    this.search.clear();
    this.imdb.clear();
    this.gists.clear();
    this.users.clear();
    this.externalIds.clear();
    this.raw.clear();
    this.requests.length = 0;
  },
  /** Requests to a host, in order. */
  to(host: string): URL[] {
    return this.requests.filter((u) => u.hostname === host);
  },
};

function findPayload(entry: TmdbEntry) {
  const common = {
    id: entry.tmdbId,
    poster_path: entry.posterPath === undefined ? `/p${entry.tmdbId}.jpg` : entry.posterPath,
    vote_average: entry.rating ?? 7.84,
    vote_count: entry.votes ?? 100,
  };
  return entry.mediaType === "movie"
    ? { movie_results: [{ ...common, title: entry.title, release_date: `${entry.year}-05-01` }], tv_results: [] }
    : { movie_results: [], tv_results: [{ ...common, name: entry.title, first_air_date: `${entry.year}-05-01` }] };
}

function detailsPayload(entry: TmdbEntry) {
  const d = entry.details ?? {};
  const base = {
    id: entry.tmdbId,
    poster_path: entry.posterPath === undefined ? `/p${entry.tmdbId}.jpg` : entry.posterPath,
    backdrop_path: d.backdropPath === undefined ? `/b${entry.tmdbId}.jpg` : d.backdropPath,
    vote_average: entry.rating ?? 7.84,
    vote_count: entry.votes ?? 100,
    overview: d.overview ?? "",
    genres: (d.genres ?? []).map((name, id) => ({ id, name })),
    credits: { cast: d.cast ?? [] },
    videos: { results: d.trailerKey ? [{ site: "YouTube", type: "Trailer", key: d.trailerKey }] : [] },
  };
  return entry.mediaType === "movie"
    ? { ...base, title: entry.title, release_date: `${entry.year}-05-01`, runtime: d.runtime }
    : { ...base, name: entry.title, first_air_date: `${entry.year}-05-01`, episode_run_time: d.runtime ? [d.runtime] : [] };
}

const fail = (f: Failure): Reply => ({ status: f.status, headers: f.headers });
const notFound: Reply = { status: 404 };

/** The answer the real service would give for a request URL, given the current `world`. */
export function respond(url: URL): Reply {
  const path = url.pathname;
  if (url.hostname === "api.themoviedb.org") {
    if (/^\/3\/search\/multi$/.test(path)) {
      const query = url.searchParams.get("query")?.trim() ?? "";
      const entries = world.search.get(query);
      if (!entries) return { status: 200, json: { results: [] } };
      if (isFailure(entries)) return fail(entries);
      const results = entries.map((entry) => {
        const common = {
          id: entry.tmdbId,
          poster_path: entry.posterPath === undefined ? `/p${entry.tmdbId}.jpg` : entry.posterPath,
          vote_average: entry.rating ?? 7.84,
          vote_count: entry.votes ?? 100,
        };
        return entry.mediaType === "movie"
          ? { ...common, media_type: "movie", title: entry.title, release_date: `${entry.year}-05-01` }
          : { ...common, media_type: "tv", name: entry.title, first_air_date: `${entry.year}-05-01` };
      });
      return { status: 200, json: { results } };
    }
    if (/^\/3\/watch\/providers\/regions$/.test(path)) {
      const configured = world.regions.get("regions");
      if (configured !== undefined) {
        if (isFailure(configured)) return fail(configured);
        return { status: 200, json: configured };
      }
      return {
        status: 200,
        json: {
          results: [
            { iso_3166_1: "AR", english_name: "Argentina" },
            { iso_3166_1: "BR", english_name: "Brazil" },
            { iso_3166_1: "CO", english_name: "Colombia" },
            { iso_3166_1: "US", english_name: "United States" },
          ],
        },
      };
    }
    const provider = /^\/3\/(movie|tv)\/(\d+)\/watch\/providers$/.exec(path);
    if (provider) {
      const key = `${provider[1]}-${provider[2]}`;
      const configured = world.providers.get(key);
      if (configured !== undefined) {
        if (isFailure(configured)) return fail(configured);
        if (isRecord(configured)) {
          const results = "results" in configured ? configured.results : configured;
          return { status: 200, json: { results } };
        }
        return { status: 200, json: configured };
      }
      return { status: 200, json: { results: {} } };
    }
    const find = /^\/3\/find\/([^/]+)$/.exec(path);
    if (find) {
      const entry = world.tmdb.get(decodeURIComponent(find[1]!));
      if (!entry) return { status: 200, json: { movie_results: [], tv_results: [] } };
      return isFailure(entry) ? fail(entry) : { status: 200, json: findPayload(entry) };
    }
    const external = /^\/3\/(movie|tv)\/(\d+)\/external_ids$/.exec(path);
    if (external) {
      const key = `${external[1]}-${external[2]}`;
      const set = world.externalIds.get(key);
      if (set !== undefined) return isFailure(set) ? fail(set) : { status: 200, json: { id: Number(external[2]), imdb_id: set } };
      const found = [...world.tmdb.entries()].find(
        ([, e]) => !isFailure(e) && e.tmdbId === Number(external[2]) && e.mediaType === external[1],
      );
      return found ? { status: 200, json: { id: Number(external[2]), imdb_id: found[0] } } : notFound;
    }
    const details = /^\/3\/(movie|tv)\/(\d+)$/.exec(path);
    if (details) {
      const entry = [...world.tmdb.values()].find((e): e is TmdbEntry => !isFailure(e) && e.tmdbId === Number(details[2]) && e.mediaType === details[1]);
      return entry ? { status: 200, json: detailsPayload(entry) } : notFound;
    }
    return notFound;
  }
  if (url.hostname === "proxy.cors.dev") {
    const upstream = /^\/(https:\/\/v3\.sg\.media-imdb\.com\/suggestion\/x\/[^/]+\.json)$/.exec(url.pathname)?.[1];
    if (!upstream) return notFound;
    const id = /\/suggestion\/x\/([^/]+?)\.json$/.exec(new URL(upstream).pathname)?.[1] ?? "";
    const entry = world.imdb.get(id);
    if (!entry) return { status: 200, json: { d: [] } };
    if (isFailure(entry)) return fail(entry);
    return { status: 200, json: { d: [{ id, l: entry.title, y: entry.year, i: entry.poster ? { imageUrl: entry.poster } : undefined }] } };
  }
  if (url.hostname === "api.github.com") {
    const gist = /^\/gists\/([^/]+)$/.exec(path);
    if (gist) {
      const found = world.gists.get(gist[1]!);
      if (!found) return notFound;
      return isFailure(found) ? fail(found) : { status: 200, json: found };
    }
    const user = /^\/users\/([^/]+)\/gists$/.exec(path);
    if (user) {
      const list = world.users.get(user[1]!);
      if (!list) return notFound;
      return isFailure(list) ? fail(list) : { status: 200, json: list };
    }
    return notFound;
  }
  if (url.hostname === "gist.githubusercontent.com") {
    const text = world.raw.get(path.split("/").pop() ?? "");
    return text === undefined ? notFound : { status: 200, text };
  }
  return notFound;
}

/** Shorthand: a gist with one text file. */
export function textGist(content: string, filename = "movies.txt") {
  return { files: { [filename]: { filename, type: "text/plain", content } } };
}

export const imdbLink = (n: number | string) => `https://www.imdb.com/title/tt${String(n).padStart(7, "0")}/`;
export const imdbId = (n: number | string) => `tt${String(n).padStart(7, "0")}`;
