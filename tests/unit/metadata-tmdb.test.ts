import { describe, expect, it } from "vitest";
import {
  backdropUrl,
  detailsUrl,
  externalIdsUrl,
  findUrl,
  normalizeDetails,
  normalizeExternalIds,
  normalizeFind,
  posterUrl,
  posterW500Url,
  posterW780Url,
  roundScore,
  tmdbPageUrl,
} from "../../src/lib/metadata/tmdb";

const movieHit = {
  movie_results: [
    { id: 949, title: "Heat", release_date: "1995-12-15", poster_path: "/heat.jpg", vote_average: 8.712, vote_count: 7000 },
  ],
  tv_results: [],
};
const tvHit = {
  movie_results: [],
  tv_results: [{ id: 1396, name: "Breaking Bad", first_air_date: "2008-01-20", poster_path: "/bb.jpg", vote_average: 8.9, vote_count: 12000 }],
};

describe("TMDB find", () => {
  it("TMDB match hydrates the card from a movie result", () => {
    // Arrange
    const payload = movieHit;

    // Act
    const details = normalizeFind(payload);

    // Assert
    expect(details).toEqual({
      source: "tmdb",
      tmdbId: 949,
      mediaType: "movie",
      title: "Heat",
      year: 1995,
      posterUrl: "https://image.tmdb.org/t/p/w500/heat.jpg",
      rating: 8.7,
    });
  });

  it("TV titles resolve through TMDB using the series name and first air year", () => {
    // Arrange
    const payload = tvHit;

    // Act
    const details = normalizeFind(payload);

    // Assert
    expect(details).toMatchObject({ mediaType: "tv", tmdbId: 1396, title: "Breaking Bad", year: 2008, rating: 8.9 });
  });

  it("prefers the movie result when both kinds are present", () => {
    // Arrange
    const payload = { movie_results: movieHit.movie_results, tv_results: tvHit.tv_results };

    // Act
    const details = normalizeFind(payload);

    // Assert
    expect(details?.mediaType).toBe("movie");
  });

  it("Empty TMDB result is a failure", () => {
    // Arrange
    const payloads = [{ movie_results: [], tv_results: [] }, {}, null, "nope", { movie_results: [{}] }];

    // Act
    const results = payloads.map(normalizeFind);

    // Assert
    expect(results).toEqual([null, null, null, null, null]);
  });

  it("omits the poster when TMDB has none and tolerates a missing date", () => {
    // Arrange
    const payload = { movie_results: [{ id: 1, title: "X", release_date: "", poster_path: null, vote_average: 5, vote_count: 3 }] };

    // Act
    const details = normalizeFind(payload);

    // Assert
    expect(details).toMatchObject({ posterUrl: null, year: null, title: "X" });
  });
});

describe("score normalization", () => {
  it("Score is rounded to one decimal place", () => {
    // Arrange
    const average = 8.712;

    // Act
    const score = roundScore(average, 120);

    // Assert
    expect(score).toBe(8.7);
  });

  it("Unrated title shows no score when the vote count is zero", () => {
    // Arrange
    const cases: Array<[unknown, unknown]> = [
      [7.4, 0],
      [0, 0],
      [undefined, 10],
      ["8", 10],
    ];

    // Act
    const scores = cases.map(([avg, count]) => roundScore(avg, count));

    // Assert
    expect(scores).toEqual([null, null, null, null]);
  });

  it("Unrated title yields no rating on the find result", () => {
    // Arrange
    const payload = { movie_results: [{ id: 2, title: "New", release_date: "2026-01-01", vote_average: 0, vote_count: 0 }] };

    // Act
    const details = normalizeFind(payload);

    // Assert
    expect(details?.rating).toBeNull();
  });
});

describe("URL building", () => {
  it("sends the key as the api_key query parameter on the find request", () => {
    // Arrange
    const imdbId = "tt0113277";

    // Act
    const url = new URL(findUrl(imdbId, "KEY123"));

    // Assert
    expect(url.origin + url.pathname).toBe("https://api.themoviedb.org/3/find/tt0113277");
    expect(url.searchParams.get("api_key")).toBe("KEY123");
    expect(url.searchParams.get("external_source")).toBe("imdb_id");
  });

  it("requests details with credits and videos appended", () => {
    // Arrange
    const type = "tv";

    // Act
    const url = new URL(detailsUrl(type, 1396, "KEY123"));

    // Assert
    expect(url.pathname).toBe("/3/tv/1396");
    expect(url.searchParams.get("append_to_response")).toBe("credits,videos");
    expect(url.searchParams.get("api_key")).toBe("KEY123");
  });

  it("builds poster and backdrop image URLs and tolerates an absent path", () => {
    // Arrange
    const path = "/abc.jpg";

    // Act
    const urls = [posterUrl(path), backdropUrl(path), posterUrl(null), backdropUrl(undefined)];

    // Assert
    expect(urls).toEqual([
      "https://image.tmdb.org/t/p/w500/abc.jpg",
      "https://image.tmdb.org/t/p/w1280/abc.jpg",
      null,
      null,
    ]);
  });

  it("builds the w500 and w780 poster variants", () => {
    // Arrange
    const path = "/heat.jpg";

    // Act
    const urls = [posterW500Url(path), posterW780Url(path), posterW500Url(null), posterW780Url(null)];

    // Assert
    expect(urls).toEqual([
      "https://image.tmdb.org/t/p/w500/heat.jpg",
      "https://image.tmdb.org/t/p/w780/heat.jpg",
      null,
      null,
    ]);
  });

  it("builds the TMDB page URL from the media type and id", () => {
    // Arrange
    const inputs: Array<["movie" | "tv", number]> = [
      ["movie", 949],
      ["tv", 1396],
    ];

    // Act
    const urls = inputs.map(([t, id]) => tmdbPageUrl(t, id));

    // Assert
    expect(urls).toEqual(["https://www.themoviedb.org/movie/949", "https://www.themoviedb.org/tv/1396"]);
  });
});

describe("TMDB details", () => {
  const movie = {
    id: 949,
    title: "Heat",
    release_date: "1995-12-15",
    poster_path: "/heat.jpg",
    backdrop_path: "/heat-bg.jpg",
    vote_average: 8.3,
    vote_count: 7000,
    overview: "A group of professional bank robbers.",
    genres: [{ id: 28, name: "Action" }, { id: 80, name: "Crime" }],
    runtime: 170,
    credits: { cast: Array.from({ length: 14 }, (_, i) => ({ name: `Actor ${i + 1}`, character: `Role ${i + 1}` })) },
    videos: {
      results: [
        { site: "Vimeo", type: "Trailer", key: "vimeo1" },
        { site: "YouTube", type: "Teaser", key: "tease" },
        { site: "YouTube", type: "Trailer", key: "yt123" },
      ],
    },
  };

  it("TMDB section renders for a movie: maps genres, runtime, top ten cast, and the YouTube trailer", () => {
    // Arrange
    const payload = movie;

    // Act
    const details = normalizeDetails(payload, "movie");

    // Assert
    expect(details).toMatchObject({
      tmdbId: 949,
      mediaType: "movie",
      title: "Heat",
      year: 1995,
      rating: 8.3,
      overview: "A group of professional bank robbers.",
      genres: ["Action", "Crime"],
      runtimeMinutes: 170,
      posterUrl: "https://image.tmdb.org/t/p/w500/heat.jpg",
      backdropUrl: "https://image.tmdb.org/t/p/w1280/heat-bg.jpg",
      trailerUrl: "https://www.youtube.com/watch?v=yt123",
      pageUrl: "https://www.themoviedb.org/movie/949",
    });
    expect(details?.cast).toHaveLength(10);
    expect(details?.cast[0]).toEqual({ name: "Actor 1", character: "Role 1" });
  });

  it("uses the first episode runtime and series fields for TV", () => {
    // Arrange
    const payload = {
      id: 1396,
      name: "Breaking Bad",
      first_air_date: "2008-01-20",
      episode_run_time: [47, 45],
      vote_average: 8.9,
      vote_count: 100,
      overview: "A teacher.",
      genres: [],
    };

    // Act
    const details = normalizeDetails(payload, "tv");

    // Assert
    expect(details).toMatchObject({ title: "Breaking Bad", year: 2008, runtimeMinutes: 47, mediaType: "tv" });
  });

  it("omits fields TMDB does not provide", () => {
    // Arrange
    const payload = { id: 5, title: "Bare" };

    // Act
    const details = normalizeDetails(payload, "movie");

    // Assert
    expect(details).toMatchObject({
      title: "Bare",
      year: null,
      rating: null,
      overview: null,
      genres: [],
      runtimeMinutes: null,
      cast: [],
      trailerUrl: null,
      posterUrl: null,
      backdropUrl: null,
    });
  });

  it("returns null for an unusable details payload", () => {
    // Arrange
    const payloads = [null, "x", {}, { id: 3 }];

    // Act
    const results = payloads.map((p) => normalizeDetails(p, "movie"));

    // Assert
    expect(results).toEqual([null, null, null, null]);
  });
});

describe("TMDB external ids", () => {
  it("builds the external_ids URL with the key as the api_key parameter", () => {
    // Arrange
    const type = "tv";

    // Act
    const url = new URL(externalIdsUrl(type, 1396, "KEY123"));

    // Assert
    expect(url.origin + url.pathname).toBe("https://api.themoviedb.org/3/tv/1396/external_ids");
    expect(url.searchParams.get("api_key")).toBe("KEY123");
  });

  it("reads the IMDb id when present", () => {
    // Arrange
    const payload = { id: 278, imdb_id: "tt0111161", wikidata_id: "Q172241" };

    // Act
    const id = normalizeExternalIds(payload);

    // Assert
    expect(id).toBe("tt0111161");
  });

  it("returns null when the IMDb id is null, empty, malformed, or the payload unusable", () => {
    // Arrange
    const payloads = [{ imdb_id: null }, { imdb_id: "" }, { imdb_id: "nm0000093" }, { imdb_id: "tt12" }, {}, null, "x"];

    // Act
    const ids = payloads.map(normalizeExternalIds);

    // Assert
    expect(ids.every((id) => id === null)).toBe(true);
  });
});
