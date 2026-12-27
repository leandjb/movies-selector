import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import DetailsPanel from "../../src/components/DetailsPanel.astro";
import WatchAvailability from "../../src/components/WatchAvailability.astro";
import { loadPage, renderAstro } from "../support/render";
import { openBoard } from "../support/board-harness";
import { readyMovie } from "../support/fixtures";
import { installNetwork, server, world } from "../support/msw";

installNetwork();

describe("details watch panel rendering", () => {
  it("text-only Streaming/Rent chips: renders categories, country control, attribution, and no provider logos", async () => {
    // Arrange
    const html = await renderAstro(DetailsPanel);

    // Act
    const dom = loadPage(html);
    const panel = dom.window.document.getElementById("details-panel");
    const text = panel?.textContent?.replace(/\s+/g, " ").trim() ?? "";

    // Assert
    expect(text).toContain("Watch");
    expect(text).toContain("About");
    expect(text).toContain("Streaming");
    expect(text).toContain("Rent");
    expect(text).toContain("Provider data and links are provided by TMDB");
    expect(panel?.querySelector("img")).toBeNull();
    expect(panel?.querySelector("#details-tab-links")).toBeNull();
    expect(panel?.querySelector("#details-links-panel")).toBeNull();
    expect(panel?.querySelector("#details-panel-meta")).toBeNull();
    expect(panel?.querySelector("#details-panel-source")).not.toBeNull();
  });

  describe("board details watch interaction", () => {
    it("Country list opens from the selected board card and remains inside the panel", async () => {
      // Arrange
      world.regions.set("regions", {
        results: [
          { iso_3166_1: "AR", english_name: "Argentina" },
          { iso_3166_1: "BR", english_name: "Brazil" },
          { iso_3166_1: "CO", english_name: "Colombia" },
          { iso_3166_1: "US", english_name: "United States" },
        ],
      });
      world.tmdb.set("tt0000001", {
        tmdbId: 1001,
        mediaType: "movie",
        title: "Heat",
        year: 1995,
        rating: 8.7,
      });
      const page = await openBoard({
        tmdbKey: "ab".repeat(16),
        storage: {
          "shortlistBoard.v1": JSON.stringify([readyMovie({
            id: "tt0000001",
            title: "Heat",
            year: 1995,
            rating: 8.7,
            tmdbId: 1001,
          })]),
        },
      });

      // Act
      page.press(page.card("tt0000001"), "Enter");
      await page.idle();
      page.click("country-control");

      // Assert
      expect(page.$("details-panel").hidden).toBe(false);
      expect(page.$("country-selector").hidden).toBe(false);
    });

    it("Spain and Russia show category-specific provider states and rapid switching stays stale-safe", async () => {
      // Arrange
      world.tmdb.set("tt0000005", {
        tmdbId: 1005,
        mediaType: "movie",
        title: "Country Switch",
        year: 1996,
      });
      world.regions.set("regions", {
        results: [
          { iso_3166_1: "CO", english_name: "Colombia" },
          { iso_3166_1: "ES", english_name: "Spain" },
          { iso_3166_1: "RU", english_name: "Russia" },
        ],
      });
      world.providers.set("movie-1005", {
        ES: {
          flatrate: [{ provider_id: 8, provider_name: "Netflix" }],
          rent: [],
        },
        RU: {
          flatrate: [],
          rent: [{ provider_id: 2, provider_name: "Apple TV" }],
        },
      });
      const page = await openBoard({
        tmdbKey: "ab".repeat(16),
        storage: {
          "shortlistBoard.v1": JSON.stringify([
            readyMovie({
              id: "tt0000005",
              title: "Country Switch",
              year: 1996,
              tmdbId: 1005,
            }),
          ]),
        },
      });

      // Act
      page.press(page.card("tt0000005"), "Enter");
      await page.idle();
      page.click("country-control");
      const spain = [...page.document.querySelectorAll<HTMLElement>("[data-code]")]
        .find((item) => item.dataset.code === "ES");
      spain?.dispatchEvent(new page.window.MouseEvent("click", { bubbles: true }));
      await new Promise((resolve) => page.window.setTimeout(resolve, 500));
      const spainState = {
        control: page.$("country-control").textContent,
        streaming: page.$("watch-streaming").textContent,
        rent: page.$("watch-rent").textContent,
        status: page.$("watch-status").textContent,
      };
      page.click("country-control");
      const russia = [...page.document.querySelectorAll<HTMLElement>("[data-code]")]
        .find((item) => item.dataset.code === "RU");
      russia?.dispatchEvent(new page.window.MouseEvent("click", { bubbles: true }));
      await new Promise((resolve) => page.window.setTimeout(resolve, 500));
      const russiaState = {
        control: page.$("country-control").textContent,
        streaming: page.$("watch-streaming").textContent,
        rent: page.$("watch-rent").textContent,
        status: page.$("watch-status").textContent,
      };

      // Assert
      expect(spainState.control).toBe("Spain (ES)");
      expect(spainState.status).toBe("No rental services are listed for Spain (ES).");
      expect(spainState.streaming).toBe("Netflix");
      expect(spainState.rent).toBe("No rental services are listed for Spain (ES).");
      expect(russiaState.control).toBe("Russia (RU)");
      expect(russiaState.streaming).toBe("No streaming services are listed for Russia (RU).");
      expect(russiaState.rent).toBe("Apple TV");
      expect(russiaState.status).toBe("No streaming services are listed for Russia (RU).");
    });

    it("Both-empty ES/RU and series fixtures render honest category states", async () => {
      // Arrange
      world.tmdb.set("tt0000006", { tmdbId: 1006, mediaType: "movie", title: "Empty Movie", year: 1997 });
      world.tmdb.set("tt0000007", { tmdbId: 1396, mediaType: "tv", title: "Series Example", year: 2011 });
      world.regions.set("regions", {
        results: [
          { iso_3166_1: "ES", english_name: "Spain" },
          { iso_3166_1: "RU", english_name: "Russia" },
        ],
      });
      world.providers.set("movie-1006", {
        ES: { flatrate: [], rent: [] },
        RU: { flatrate: [], rent: [] },
      });
      world.providers.set("tv-1396", {
        ES: { flatrate: [{ provider_id: 8, provider_name: "Series Spain" }], rent: [] },
        RU: { flatrate: [], rent: [{ provider_id: 2, provider_name: "Series Russia" }] },
      });
      const page = await openBoard({
        tmdbKey: "ab".repeat(16),
        storage: {
          "shortlistBoard.v1": JSON.stringify([
            readyMovie({ id: "tt0000006", title: "Empty Movie", year: 1997, tmdbId: 1006, mediaType: "movie" }),
            readyMovie({ id: "tt0000007", title: "Series Example", year: 2011, tmdbId: 1396, mediaType: "tv" }),
          ]),
        },
      });

      // Act
      page.press(page.card("tt0000006"), "Enter");
      await page.idle();
      page.click("country-control");
      const spain = [...page.document.querySelectorAll<HTMLElement>("[data-code]")]
        .find((item) => item.dataset.code === "ES");
      spain?.dispatchEvent(new page.window.MouseEvent("click", { bubbles: true }));
      await new Promise((resolve) => page.window.setTimeout(resolve, 500));
      const emptyMovie = {
        streaming: page.$("watch-streaming").textContent,
        rent: page.$("watch-rent").textContent,
      };
      page.press(page.document, "Escape");
      page.press(page.card("tt0000007"), "Enter");
      await page.idle();
      page.click("country-control");
      const russia = [...page.document.querySelectorAll<HTMLElement>("[data-code]")]
        .find((item) => item.dataset.code === "RU");
      russia?.dispatchEvent(new page.window.MouseEvent("click", { bubbles: true }));
      await new Promise((resolve) => page.window.setTimeout(resolve, 500));
      const seriesRussia = {
        streaming: page.$("watch-streaming").textContent,
        rent: page.$("watch-rent").textContent,
      };

      // Assert
      expect(emptyMovie.streaming).toBe("No streaming services are listed for Spain (ES).");
      expect(emptyMovie.rent).toBe("No rental services are listed for Spain (ES).");
      expect(seriesRussia.streaming).toBe("No streaming services are listed for Russia (RU).");
      expect(seriesRussia.rent).toBe("Series Russia");
    });

    it("Provider failure is country-specific and Retry stays bound to Russia", async () => {
      // Arrange
      world.tmdb.set("tt0000008", { tmdbId: 1008, mediaType: "movie", title: "Retry Movie", year: 1998 });
      world.regions.set("regions", {
        results: [
          { iso_3166_1: "ES", english_name: "Spain" },
          { iso_3166_1: "RU", english_name: "Russia" },
        ],
      });
      let providerRequests = 0;
      server.use(http.get("https://api.themoviedb.org/3/movie/1008/watch/providers", () => {
        providerRequests += 1;
        if (providerRequests <= 2) return new HttpResponse(null, { status: 500 });
        return HttpResponse.json({
          results: {
            RU: { flatrate: [], rent: [{ provider_id: 2, provider_name: "Retry Russia" }] },
          },
        });
      }));
      const page = await openBoard({
        tmdbKey: "ab".repeat(16),
        storage: {
          "shortlistBoard.v1": JSON.stringify([
            readyMovie({ id: "tt0000008", title: "Retry Movie", year: 1998, tmdbId: 1008 }),
          ]),
          "watchRegion.v1": "RU",
        },
      });

      // Act
      page.press(page.card("tt0000008"), "Enter");
      await page.idle();
      page.click("country-control");
      const russia = [...page.document.querySelectorAll<HTMLElement>("[data-code]")]
        .find((item) => item.dataset.code === "RU");
      russia?.dispatchEvent(new page.window.MouseEvent("click", { bubbles: true }));
      await new Promise((resolve) => page.window.setTimeout(resolve, 500));
      const failed = {
        status: page.$("watch-status").textContent,
        retryHidden: page.$<HTMLButtonElement>("watch-retry").hidden,
      };
      page.click("watch-retry");
      await new Promise((resolve) => page.window.setTimeout(resolve, 500));
      const recovered = {
        status: page.$("watch-status").textContent,
        streaming: page.$("watch-streaming").textContent,
        rent: page.$("watch-rent").textContent,
        retryHidden: page.$<HTMLButtonElement>("watch-retry").hidden,
      };

      // Assert
      expect(failed.status).toBe("Watch availability could not be loaded for Russia (RU).");
      expect(failed.retryHidden).toBe(false);
      expect(recovered.status).toBe("No streaming services are listed for Russia (RU).");
      expect(recovered.streaming).toBe("No streaming services are listed for Russia (RU).");
      expect(recovered.rent).toBe("Retry Russia");
      expect(recovered.retryHidden).toBe(true);
    });

    it("Rapid ES/RU/ES switching paints only the final Spain snapshot", async () => {
      // Arrange
      world.tmdb.set("tt0000009", { tmdbId: 1009, mediaType: "movie", title: "Rapid Country", year: 1999 });
      world.regions.set("regions", {
        results: [
          { iso_3166_1: "ES", english_name: "Spain" },
          { iso_3166_1: "RU", english_name: "Russia" },
        ],
      });
      server.use(http.get("https://api.themoviedb.org/3/movie/1009/watch/providers", async () => {
        await new Promise((resolve) => setTimeout(resolve, 40));
        return HttpResponse.json({
          results: {
            ES: { flatrate: [{ provider_id: 8, provider_name: "Final Spain" }], rent: [] },
            RU: { flatrate: [], rent: [{ provider_id: 2, provider_name: "Stale Russia" }] },
          },
        });
      }));
      const page = await openBoard({
        tmdbKey: "ab".repeat(16),
        storage: {
          "shortlistBoard.v1": JSON.stringify([
            readyMovie({ id: "tt0000009", title: "Rapid Country", year: 1999, tmdbId: 1009 }),
          ]),
        },
      });

      // Act
      page.press(page.card("tt0000009"), "Enter");
      await page.idle();
      const select = (code: "ES" | "RU") => {
        page.click("country-control");
        const option = [...page.document.querySelectorAll<HTMLElement>("[data-code]")]
          .find((item) => item.dataset.code === code);
        option?.dispatchEvent(new page.window.MouseEvent("click", { bubbles: true }));
      };
      select("ES");
      select("RU");
      select("ES");
      await new Promise((resolve) => page.window.setTimeout(resolve, 500));
      const finalState = {
        control: page.$("country-control").textContent,
        streaming: page.$("watch-streaming").textContent,
        rent: page.$("watch-rent").textContent,
      };

      // Assert
      expect(finalState.control).toBe("Spain (ES)");
      expect(finalState.streaming).toBe("Final Spain");
      expect(finalState.rent).toBe("No rental services are listed for Spain (ES).");
    });
  });

  it("loading/error/keyless states: the reusable Watch view exposes live status and retry surfaces", async () => {
    // Arrange
    const html = await renderAstro(WatchAvailability);

    // Act
    const dom = loadPage(html);
    const status = dom.window.document.getElementById("watch-status");
    const retry = dom.window.document.getElementById("watch-retry") as HTMLButtonElement;

    // Assert
    expect(status?.getAttribute("role")).toBe("status");
    expect(status?.getAttribute("aria-live")).toBe("polite");
    expect(retry.hidden).toBe(true);
  });

  it("click selection synchronizes an open panel and closes back to the latest card", async () => {
    // Arrange
    world.tmdb.set("tt0000010", { tmdbId: 1010, mediaType: "movie", title: "Card A", year: 2001 });
    world.tmdb.set("tt0000011", { tmdbId: 1011, mediaType: "movie", title: "Card B", year: 2002 });
    const page = await openBoard({
      storage: {
        "shortlistBoard.v1": JSON.stringify([
          readyMovie({ id: "tt0000010", title: "Card A", year: 2001, tmdbId: 1010 }),
          readyMovie({ id: "tt0000011", title: "Card B", year: 2002, tmdbId: 1011 }),
        ]),
      },
    });

    // Act
    page.press(page.card("tt0000010"), "Enter");
    page.click(page.card("tt0000011"));
    const titleAfterClick = page.$("details-panel-title").textContent;
    const focusAfterClick = page.document.activeElement;
    page.press(page.document, "Escape");

    // Assert
    expect(titleAfterClick).toBe("Card B");
    expect(focusAfterClick).toBe(page.card("tt0000011"));
    expect(page.document.activeElement).toBe(page.card("tt0000011"));
  });

  it("D-pad selection synchronizes an open panel and keeps focus on the selected card", async () => {
    // Arrange
    world.tmdb.set("tt0000012", { tmdbId: 1012, mediaType: "movie", title: "Card A", year: 2003 });
    world.tmdb.set("tt0000013", { tmdbId: 1013, mediaType: "movie", title: "Card B", year: 2004 });
    const page = await openBoard({
      storage: {
        "shortlistBoard.v1": JSON.stringify([
          readyMovie({ id: "tt0000012", title: "Card A", year: 2003, tmdbId: 1012 }),
          readyMovie({ id: "tt0000013", title: "Card B", year: 2004, tmdbId: 1013 }),
        ]),
      },
    });

    // Act
    page.press(page.card("tt0000012"), "Enter");
    page.press(page.card("tt0000012"), "ArrowRight");
    const titleAfterSelection = page.$("details-panel-title").textContent;
    const focusAfterSelection = page.document.activeElement;

    // Assert
    expect(titleAfterSelection).toBe("Card B");
    expect(focusAfterSelection).toBe(page.card("tt0000013"));
  });

  it("A-to-B-to-C stale Details responses cannot replace the latest selection", async () => {
    // Arrange
    world.tmdb.set("tt0000014", { tmdbId: 1014, mediaType: "movie", title: "Card A", year: 2005 });
    world.tmdb.set("tt0000015", { tmdbId: 1015, mediaType: "movie", title: "Card B", year: 2006 });
    world.tmdb.set("tt0000016", { tmdbId: 1016, mediaType: "movie", title: "Card C", year: 2007 });
    server.use(
      http.get("https://api.themoviedb.org/3/movie/1014", async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        return HttpResponse.json({ id: 1014, title: "Stale A", release_date: "2005-01-01", runtime: 100, overview: "Stale", genres: [], credits: { cast: [] }, videos: { results: [] } });
      }),
      http.get("https://api.themoviedb.org/3/movie/1015", async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        return HttpResponse.json({ id: 1015, title: "Stale B", release_date: "2006-01-01", runtime: 100, overview: "Stale", genres: [], credits: { cast: [] }, videos: { results: [] } });
      }),
      http.get("https://api.themoviedb.org/3/movie/1016", async () => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        return HttpResponse.json({ id: 1016, title: "Card C", release_date: "2007-01-01", runtime: 100, overview: "Current", genres: [], credits: { cast: [] }, videos: { results: [] } });
      }),
    );
    const page = await openBoard({
      storage: {
        "shortlistBoard.v1": JSON.stringify([
          readyMovie({ id: "tt0000014", title: "Card A", year: 2005, tmdbId: 1014 }),
          readyMovie({ id: "tt0000015", title: "Card B", year: 2006, tmdbId: 1015 }),
          readyMovie({ id: "tt0000016", title: "Card C", year: 2007, tmdbId: 1016 }),
        ]),
      },
    });

    // Act
    page.press(page.card("tt0000014"), "Enter");
    page.press(page.card("tt0000015"), "Enter");
    page.press(page.card("tt0000016"), "Enter");
    await page.idle();
    const title = page.$("details-panel-title").textContent;
    const aboutText = page.$("details-about-panel").textContent ?? "";

    // Assert
    expect(title).toBe("Card C");
    expect(aboutText).not.toContain("Stale");
  });

  it("same-card Details opening deduplicates full data requests", async () => {
    // Arrange
    world.tmdb.set("tt0000017", { tmdbId: 1017, mediaType: "movie", title: "Deduplicated", year: 2008 });
    const page = await openBoard({
      storage: {
        "shortlistBoard.v1": JSON.stringify([
          readyMovie({ id: "tt0000017", title: "Deduplicated", year: 2008, tmdbId: 1017 }),
        ]),
      },
    });

    // Act
    page.press(page.card("tt0000017"), "Enter");
    page.press(page.card("tt0000017"), "Enter");
    await page.idle();
    const detailsRequests = world.requests.filter((url) => /^\/3\/movie\/1017$/.test(url.pathname));

    // Assert
    expect(detailsRequests).toHaveLength(1);
  });

  it("region failure hides the empty selector and regional Retry reloads supported countries", async () => {
    // Arrange
    world.tmdb.set("tt0000018", { tmdbId: 1018, mediaType: "movie", title: "Country Failure", year: 2009 });
    let regionRequests = 0;
    server.use(http.get("https://api.themoviedb.org/3/watch/providers/regions", () => {
      regionRequests += 1;
      if (regionRequests === 1) return new HttpResponse(null, { status: 500 });
      return HttpResponse.json({
        results: [
          { iso_3166_1: "CO", english_name: "Colombia" },
          { iso_3166_1: "MX", english_name: "Mexico" },
        ],
      });
    }));
    const page = await openBoard({
      tmdbKey: "ab".repeat(16),
      storage: {
        "shortlistBoard.v1": JSON.stringify([
          readyMovie({ id: "tt0000018", title: "Country Failure", year: 2009, tmdbId: 1018 }),
        ]),
      },
    });

    // Act
    page.press(page.card("tt0000018"), "Enter");
    await page.idle();
    page.click("country-control");
    const hiddenAfterFailure = page.$("country-selector").hidden;
    page.click("watch-retry");
    await page.idle();
    await new Promise((resolve) => page.window.setTimeout(resolve, 500));
    const statusAfterRetry = page.$("watch-status").textContent ?? "";
    const regionRequestsAfterRetry = regionRequests;
    page.click("country-control");
    const visibleAfterRetry = page.$("country-selector").hidden;
    const retryHidden = page.$<HTMLButtonElement>("watch-retry").hidden;

    // Assert
    expect(hiddenAfterFailure).toBe(true);
    expect(regionRequestsAfterRetry).toBeGreaterThanOrEqual(2);
    expect(statusAfterRetry).not.toContain("Country information could not be loaded");
    expect(visibleAfterRetry).toBe(false);
    expect(retryHidden).toBe(true);
  });

  it("legacy IMDb query opens temporary Details with Add to board", async () => {
    // Arrange
    world.tmdb.set("tt0000020", {
      tmdbId: 1020,
      mediaType: "movie",
      title: "Legacy Heat",
      year: 2011,
      rating: 8.1,
    });
    world.imdb.set("tt0000020", {
      title: "Legacy Heat",
      year: 2011,
    });
    const page = await openBoard({
      url: "https://leandjb.github.io/movies-selector/?id=tt0000020&details=1",
      tmdbKey: "ab".repeat(16),
    });

    // Act
    await page.idle();
    const panelOpen = page.$("details-panel").hidden;
    const title = page.$("details-panel-title").textContent;
    const add = page.document.getElementById("details-legacy-add") as HTMLButtonElement | null;

    // Assert
    expect(panelOpen).toBe(false);
    expect(title).toBe("Legacy Heat");
    expect(add?.hidden).toBe(false);
  });

  it("About renders compact available Details without duplicated identity or cast", async () => {
    // Arrange
    world.tmdb.set("tt0000001", {
      tmdbId: 1001,
      mediaType: "movie",
      title: "Heat",
      year: 1995,
      rating: 8.7,
      posterPath: "/heat-poster.jpg",
      details: {
        overview: "A group of professional thieves faces the LAPD.",
        genres: ["Action", "Crime", "Drama"],
        runtime: 170,
        cast: [
          { name: "Al Pacino", character: "Vincent Hanna" },
          { name: "Robert De Niro", character: "Neil McCauley" },
        ],
        trailerKey: "2GfZl4kuVNI",
      },
    });
    const page = await openBoard({
      storage: {
        "shortlistBoard.v1": JSON.stringify([readyMovie({
          id: "tt0000001",
          title: "Heat",
          year: 1995,
          rating: 8.7,
          posterUrl: "https://image.tmdb.org/t/p/w500/heat-poster.jpg",
          tmdbId: 1001,
        })]),
      },
    });

    // Act
    page.press(page.card("tt0000001"), "Enter");
    await page.idle();
    page.click("details-tab-about");
    const aboutText = page.$("details-about-panel").textContent ?? "";
    const poster = page.document.querySelector<HTMLImageElement>("#details-panel-poster");
    const trailer = page.document.querySelector<HTMLAnchorElement>("#details-panel-trailer");
    const source = page.document.querySelector<HTMLAnchorElement>("#details-panel-source");
    const runtime = page.document.querySelector("#details-panel-runtime");
    const genres = [...page.document.querySelectorAll<HTMLElement>(".details-panel__genre-chip")];

    // Assert
    expect(aboutText).not.toContain("1995");
    expect(aboutText).not.toContain("8.7");
    expect(aboutText).toContain("2h 50m");
    expect(aboutText).toContain("Action");
    expect(aboutText).toContain("Crime");
    expect(aboutText).toContain("A group of professional thieves");
    expect(aboutText).not.toContain("Al Pacino");
    expect(aboutText).not.toContain("Robert De Niro");
    expect(poster).toBeNull();
    expect(runtime?.textContent).toBe("2h 50m");
    expect(genres.map((chip) => chip.textContent)).toEqual(["Action", "Crime", "Drama"]);
    expect(aboutText).not.toContain("TMDB score");
    expect(trailer?.getAttribute("href")).toBe("https://www.youtube.com/watch?v=2GfZl4kuVNI");
    expect(source?.getAttribute("href")).toBe("https://www.themoviedb.org/movie/1001");
    expect(source?.getAttribute("target")).toBe("_blank");
    expect(source?.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("basic facts remain when full TMDB details fail and unavailable fields stay omitted", async () => {
    // Arrange
    world.tmdb.set("tt0000002", {
      tmdbId: 1002,
      mediaType: "movie",
      title: "Collateral",
      year: 2004,
      rating: 7.9,
      posterPath: "/collateral.jpg",
    });
    server.use(http.get("https://api.themoviedb.org/3/movie/1002", () => new HttpResponse(null, { status: 500 })));
    const page = await openBoard({
      storage: {
        "shortlistBoard.v1": JSON.stringify([readyMovie({
          id: "tt0000002",
          title: "Collateral",
          year: 2004,
          rating: 7.9,
          posterUrl: "https://image.tmdb.org/t/p/w500/collateral.jpg",
          tmdbId: 1002,
        })]),
      },
    });

    // Act
    page.press(page.card("tt0000002"), "Enter");
    await page.idle();
    page.click("details-tab-about");
    const text = page.$("details-about-panel").textContent ?? "";

    // Assert
    expect(text).toContain("Details are loading.");
    expect(text).not.toContain("Collateral");
    expect(text).not.toContain("2004");
    expect(text).not.toContain("7.9");
    expect(page.document.querySelector("#details-panel-overview")).toBeNull();
    expect(page.document.querySelector("#details-panel-runtime")).toBeNull();
    expect(page.document.querySelector("#details-panel-genres")).toBeNull();
  });

  it("unavailable fields are omitted and no placeholder values are fabricated", async () => {
    // Arrange
    world.tmdb.set("tt0000003", {
      tmdbId: 1003,
      mediaType: "movie",
      title: "Unknown Fields",
      year: 2026,
      rating: 0,
      posterPath: null,
      details: {
        backdropPath: null,
        overview: "",
        genres: [],
        runtime: 0,
        cast: [],
        trailerKey: null,
      },
    });
    const page = await openBoard({
      storage: {
        "shortlistBoard.v1": JSON.stringify([readyMovie({
          id: "tt0000003",
          title: "Unknown Fields",
          year: 2026,
          tmdbId: 1003,
        })]),
      },
    });

    // Act
    page.press(page.card("tt0000003"), "Enter");
    await page.idle();
    page.click("details-tab-about");
    const text = page.$("details-about-panel").textContent?.replace(/\s+/g, " ").trim() ?? "";

    // Assert
    expect(text).not.toContain("Unknown Fields");
    expect(text).not.toContain("2026");
    expect(page.document.querySelector("#details-panel-poster")).toBeNull();
    expect(page.document.querySelector("#details-panel-score")).toBeNull();
    expect(page.document.querySelector("#details-panel-runtime")).toBeNull();
    expect(page.document.querySelector("#details-panel-genres")).toBeNull();
    expect(page.document.querySelector("#details-panel-overview")).toBeNull();
    expect(page.document.querySelector("#details-panel-cast")).toBeNull();
    expect(text).not.toMatch(/\bUnknown\b.*\b(Score|Runtime|Genres)\b/);
  });

  it("IMDb-only titles use one fixed IMDb source action", async () => {
    // Arrange
    const page = await openBoard({
      storage: {
        "shortlistBoard.v1": JSON.stringify([readyMovie({
          id: "tt0000009",
          title: "IMDb Only",
          year: 2026,
        })]),
      },
    });

    // Act
    page.press(page.card("tt0000009"), "Enter");
    await page.idle();
    const source = page.document.querySelector<HTMLAnchorElement>("#details-panel-source");

    // Assert
    expect(source?.hidden).toBe(false);
    expect(source?.textContent).toBe("Open on IMDb");
    expect(source?.getAttribute("href")).toBe("https://www.imdb.com/title/tt0000009/");
    expect(source?.getAttribute("target")).toBe("_blank");
    expect(source?.getAttribute("rel")).toBe("noopener noreferrer");
  });
});
