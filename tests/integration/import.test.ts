import { delay, http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { KEYS } from "../../src/lib/storage";
import { cardView, openBoard, type BoardHarness } from "../support/board-harness";
import { imdbId, imdbLink, installNetwork, prequelFixtures, respond, server, textGist, world } from "../support/msw";

installNetwork();

const GIST_ID = "0123456789abcdef0123456789abcdef";
const OTHER_ID = "fedcba9876543210fedcba9876543210";

/** Every id from `from` up to `to` resolves on TMDB so hydration finishes quickly. */
function knownMovies(from: number, to: number) {
  for (let n = from; n <= to; n += 1) {
    world.tmdb.set(imdbId(n), { tmdbId: 1000 + n, mediaType: "movie", title: `Movie ${n}`, year: 2000 });
  }
}
const links = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => imdbLink(from + i)).join("\n");
const ids = (page: BoardHarness) => page.cards().map((c) => c.dataset.id);

function openUsername(page: BoardHarness): void {
  page.click("add-movies");
  page.click("add-method-advanced");
  page.click("add-route-username");
}

describe("paste an IMDb link", () => {
  it("Valid link creates a card immediately, before details load", async () => {
    // Arrange
    knownMovies(1, 1);
    const page = await openBoard();

    // Act
    page.paste(imdbLink(1));
    const before = page.cards().map((c) => cardView(c).title);
    await page.idle();

    // Assert
    expect(before).toEqual(["Loading…"]);
    expect(cardView(page.card(imdbId(1))).title).toBe("Movie 1");
    expect(page.toasts()).toEqual(["Added 1 movie"]);
    expect(page.$<HTMLInputElement>("imdb-input").value).toBe("");
  });

  it("Invalid link is rejected with an error toast and creates no card: Rejection names both kinds", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    page.paste("https://example.com/not-imdb");

    // Assert
    expect(page.cards()).toHaveLength(0);
    expect(page.toasts()).toEqual(["That doesn't look like a valid IMDb or TMDB title link."]);
    expect(page.document.querySelector("#toast-region .toast")?.getAttribute("role")).toBe("alert");
  });

  it("Error feedback surfaces as a toast, not a permanent status strip", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    page.paste("nope");

    // Assert
    expect(page.document.querySelectorAll("#toast-region .toast--error")).toHaveLength(1);
    expect(page.document.querySelector(".adder__feedback")).toBeNull();
  });

  it("Duplicate link is rejected", async () => {
    // Arrange
    knownMovies(1, 1);
    const page = await openBoard();
    page.paste(imdbLink(1));
    await page.idle();

    // Act
    page.paste(imdbLink(1));

    // Assert
    expect(page.cards()).toHaveLength(1);
    expect(page.toasts().at(-1)).toBe("That movie is already on the board.");
  });

  it("Paste of a localized link creates a card and Locale variants are duplicates of the same movie", async () => {
    // Arrange
    knownMovies(118881, 118881);
    const page = await openBoard();

    // Act
    page.paste("https://www.imdb.com/it/title/tt0118881/");
    page.paste("https://www.imdb.com/pt-br/title/tt0118881/?ref_=nv");
    await page.idle();

    // Assert
    expect(ids(page)).toEqual(["tt0118881"]);
    expect(page.toasts().at(-1)).toBe("That movie is already on the board.");
  });

  it("Rejection rules are unchanged: a bare id and a non-IMDb domain are rejected", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    page.paste("tt0118881");
    page.paste("https://example.com/title/tt0118881/");

    // Assert
    expect(page.cards()).toHaveLength(0);
    expect(page.toasts()).toHaveLength(2);
  });

  it("Paste rejected when the board is full: the input and button are disabled", async () => {
    // Arrange
    knownMovies(1, 9);
    const page = await openBoard();
    page.paste(links(1, 9));
    await page.idle();

    // Act
    const state = {
      input: page.$<HTMLInputElement>("imdb-input"),
      add: page.$<HTMLButtonElement>("adder-add"),
    };

    // Assert
    expect(state.input.disabled).toBe(true);
    expect(state.add.disabled).toBe(true);
    expect(state.input.placeholder).toBe("Board is full (9 / 9)");
  });

  it("Counter reflects the board size in the navbar chip", async () => {
    // Arrange
    knownMovies(1, 3);
    const page = await openBoard();
    const start = page.$("board-count-chip").textContent;

    // Act
    page.paste(links(1, 3));
    await page.idle();

    // Assert
    expect([start, page.$("board-count-chip").textContent]).toEqual(["0 / 9", "3 / 9"]);
  });

  it("Toasts auto-dismiss", async () => {
    // Arrange
    const page = await openBoard({ mount: { toastDuration: 30 } });
    page.paste("nope");
    const shown = page.toasts().length;

    // Act
    await new Promise((resolve) => setTimeout(resolve, 120));

    // Assert
    expect(shown).toBe(1);
    expect(page.toasts()).toEqual([]);
  });

  it("keeps at most three toasts visible and lets the visitor dismiss one", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    for (const n of [1, 2, 3, 4]) page.paste(`bad ${n}`);
    const visible = page.toasts().length;
    page.click(page.document.querySelector(".toast__close")!);

    // Assert
    expect(visible).toBe(3);
    expect(page.toasts()).toHaveLength(2);
  });
});

describe("import from a gist", () => {
  it("Gist URL imports its links and Mixed import result is reported", async () => {
    // Arrange
    knownMovies(1, 3);
    world.gists.set(GIST_ID, textGist(`${links(1, 3)}\n${imdbLink(1)}\nnot a link`));
    const page = await openBoard();

    // Act
    page.type("gist-input", `https://gist.github.com/octocat/${GIST_ID}`);
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(1), imdbId(2), imdbId(3)]);
    expect(page.toasts()).toEqual(["Imported movies.txt: Added 3 movies · 1 duplicate · 1 invalid"]);
    expect(page.$<HTMLInputElement>("gist-input").value).toBe("");
  });

  it("Bare gist ID is accepted and Enter in the field starts the import", async () => {
    // Arrange
    knownMovies(1, 2);
    world.gists.set(GIST_ID, textGist(links(1, 2)));
    const page = await openBoard();

    // Act
    page.type("gist-input", GIST_ID);
    page.press("gist-input", "Enter");
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(1), imdbId(2)]);
  });

  it("Localized links import from a gist", async () => {
    // Arrange
    knownMovies(118881, 118881);
    world.gists.set(GIST_ID, textGist("https://www.imdb.com/it/title/tt0118881/\nhttps://www.imdb.com/es/title/tt0118881/"));
    const page = await openBoard();

    // Act
    page.type("gist-input", GIST_ID);
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(ids(page)).toEqual(["tt0118881"]);
    expect(page.toasts()[0]).toContain("1 duplicate");
  });

  it("Movies already on the board are not duplicated by a gist import", async () => {
    // Arrange
    knownMovies(1, 3);
    world.gists.set(GIST_ID, textGist(links(1, 3)));
    const page = await openBoard();
    page.paste(imdbLink(2));
    await page.idle();

    // Act
    page.type("gist-input", GIST_ID);
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(2), imdbId(1), imdbId(3)]);
    expect(page.toasts().at(-1)).toBe("Imported movies.txt: Added 2 movies · 1 duplicate");
  });

  it("Import stops at the limit and Board limit still applies to a gist", async () => {
    // Arrange
    knownMovies(1, 12);
    world.gists.set(GIST_ID, textGist(links(1, 12)));
    const page = await openBoard();

    // Act
    page.type("gist-input", GIST_ID);
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(page.cards()).toHaveLength(9);
    expect(page.toasts()[0]).toBe("Imported movies.txt: Added 9 movies · 3 skipped (board full)");
    expect(page.$("board-count-chip").textContent).toBe("9 / 9");
  });

  it("Gist without a readable text file is reported", async () => {
    // Arrange
    world.gists.set(GIST_ID, { files: { "notes.md": { filename: "notes.md", type: "text/markdown", content: "x" } } });
    const page = await openBoard();

    // Act
    page.type("gist-input", GIST_ID);
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(page.toasts()).toEqual(["That gist has no .txt file to import."]);
    expect(page.cards()).toHaveLength(0);
  });

  it("Fetch failure is reported for a missing gist, a rate limit, and a bad reference: A source fails", async () => {
    // Arrange
    world.gists.set(OTHER_ID, { status: 403 });
    const page = await openBoard();

    // Act
    page.type("gist-input", GIST_ID);
    page.click("gist-import");
    await page.idle();
    page.type("gist-input", OTHER_ID);
    page.click("gist-import");
    await page.idle();
    page.type("gist-input", "not valid!");
    page.click("gist-import");

    // Assert
    expect(page.toasts()).toEqual([
      "That gist doesn't exist (or is private).",
      "GitHub rate limit reached — try again in a few minutes.",
      "Paste a Gist URL or ID.",
    ]);
  });

  it("Malformed Gist reference is rejected", async () => {
    // Arrange
    const fetchImpl = vi.fn();
    const page = await openBoard({ mount: { fetch: fetchImpl as unknown as typeof fetch } });

    // Act
    page.type("gist-input", "https://gist.github.com/leandjb/f14aba6d67faf726ac12a5936ccd14a30");
    page.click("gist-import");

    // Assert
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(page.cards()).toHaveLength(0);
    expect(page.toasts()).toEqual(["That doesn't look like a gist URL or ID."]);
  });

  it("Owner Gist imports its pinned revision in file order", async () => {
    // Arrange
    prequelFixtures();
    world.tmdb.set("tt42186253", { tmdbId: 42186253, mediaType: "movie", title: "Owner IMDb movie", year: 2026 });
    world.tmdb.set("tt10000001", { tmdbId: 296244, mediaType: "tv", title: "Frisco King", year: 2026 });
    world.tmdb.set("tt10000002", { tmdbId: 429, mediaType: "movie", title: "The Good, the Bad and the Ugly", year: 1966 });
    world.tmdb.set("tt10166622", { tmdbId: 10166622, mediaType: "movie", title: "Owner IMDb movie 2", year: 2026 });
    world.gists.set(GIST_ID, {
      ...textGist([
        "https://www.imdb.com/title/tt42186253/?ref_=nv_sr_srsg_0",
        "https://www.themoviedb.org/tv/296244-frisco-king",
        "https://www.themoviedb.org/movie/429-il-buono-il-brutto-il-cattivo",
        "https://www.imdb.com/title/tt10166622/",
        "0",
        "null",
        "https://www.google.com",
      ].join("\n")),
      history: [{ version: "9dee70d1234567890" }],
    });
    const page = await openBoard({ seed: true });
    const seedIds = ["tt0120915", "tt0121765", "tt0121766"];

    // Act
    page.type("gist-input", GIST_ID);
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([...seedIds, "tt42186253", "tt10000001", "tt10000002", "tt10166622"]);
    expect(page.toasts()).toEqual(["Imported movies.txt: Added 4 movies · 3 invalid"]);
  });

  it("asks for input when the gist field is empty", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    page.click("gist-import");

    // Assert
    expect(page.toasts()).toEqual(["Paste a gist URL or ID first."]);
  });

  it("Import button is disabled while a gist loads and enabled afterwards", async () => {
    // Arrange
    knownMovies(1, 1);
    world.gists.set(GIST_ID, textGist(links(1, 1)));
    const page = await openBoard();
    page.type("gist-input", GIST_ID);

    // Act
    page.click("gist-import");
    const during = page.$<HTMLButtonElement>("gist-import").disabled;
    await page.idle();

    // Assert
    expect([during, page.$<HTMLButtonElement>("gist-import").disabled]).toEqual([true, false]);
  });

  it("Close invalidates active Gist work and stale content cannot mutate the board", async () => {
    // Arrange
    let releaseGist!: (response: Response) => void;
    const fetchImpl = vi.fn((input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.hostname === "api.github.com") {
        return new Promise<Response>((resolve) => { releaseGist = resolve; });
      }
      return Promise.resolve(new Response(JSON.stringify({}), {
        status: 200,
        headers: { "content-type": "application/json" },
      }));
    });
    const page = await openBoard({ mount: { fetch: fetchImpl as unknown as typeof fetch } });

    // Act
    page.click("add-movies");
    page.click("add-method-advanced");
    page.click("add-route-gist");
    page.type("gist-input", GIST_ID);
    page.click("gist-import");
    page.click(page.document.querySelector<HTMLElement>("#add-modal .modal__x")!);
    releaseGist(new Response(JSON.stringify({
      files: {
        "movies.txt": {
          filename: "movies.txt",
          type: "text/plain",
          content: links(1, 1),
        },
      },
    }), { status: 200, headers: { "content-type": "application/json" } }));
    await page.idle();
    const closedState = [
      page.$("add-modal").hidden,
      page.document.activeElement === page.$("add-movies"),
      page.cards().length,
      page.$("gist-status").textContent,
      page.toasts().length,
    ];

    // Assert
    expect(closedState).toEqual([true, true, 0, "", 0]);
  });
});

describe("find gists by username", () => {
  const listed = [
    { id: GIST_ID, description: "Friday picks", updated_at: "2026-01-02T00:00:00Z", files: { "movies.txt": { filename: "movies.txt", type: "text/plain" } } },
    { id: "aaaa", description: "code", files: { "a.js": { filename: "a.js", type: "application/javascript" } } },
    { id: OTHER_ID, description: "Saturday", updated_at: "2026-01-09T00:00:00Z", files: { "list.txt": { filename: "list.txt", type: "text/plain" } } },
  ];

  function openUsername(page: BoardHarness): void {
    page.click("add-movies");
    page.click("add-method-advanced");
    page.click("add-route-username");
  }

  it("Username resolves to a gist list and Picklist shows importable gists only", async () => {
    // Arrange
    world.users.set("octocat", listed);
    const page = await openBoard();

    // Act
    openUsername(page);
    page.type("gist-username-input", "octocat");
    page.click("gist-username-import");
    await page.idle();

    // Assert
    const items = [...page.document.querySelectorAll<HTMLElement>(".gist-picklist__item")];
    expect(items.map((i) => i.querySelector(".gist-picklist__title")?.textContent)).toEqual(["Friday picks", "Saturday"]);
    expect(page.cards()).toHaveLength(0);
  });

  it("Picklist is D-pad operable: the first item is focused and arrows move focus", async () => {
    // Arrange
    world.users.set("octocat", listed);
    const page = await openBoard();
    openUsername(page);
    page.type("gist-username-input", "octocat");
    page.click("gist-username-import");
    await page.idle();
    const items = [...page.document.querySelectorAll<HTMLElement>(".gist-picklist__item")];

    // Act
    const first = page.document.activeElement;
    page.press(items[0]!, "ArrowDown");
    const second = page.document.activeElement;
    page.press(items[1]!, "ArrowUp");
    const backToFirst = page.document.activeElement;
    page.press(items[0]!, "Escape");

    // Assert
    expect([first, second, backToFirst]).toEqual([items[0], items[1], items[0]]);
    expect(page.document.querySelectorAll(".gist-picklist__item")).toHaveLength(0);
    expect(page.document.activeElement).toBe(page.$("add-movies"));
    expect(page.$("add-modal").hidden).toBe(true);
  });

  it("Chosen gist imports through the same pipeline", async () => {
    // Arrange
    knownMovies(1, 2);
    world.users.set("octocat", listed);
    world.gists.set(GIST_ID, textGist(links(1, 2), "friday.txt"));
    const page = await openBoard();
    openUsername(page);
    page.type("gist-username-input", "octocat");
    page.click("gist-username-import");
    await page.idle();

    // Act
    page.click(page.document.querySelector(".gist-picklist__item")!);
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(1), imdbId(2)]);
    expect(page.toasts().at(-1)).toBe("Imported friday.txt: Added 2 movies");
    expect(page.document.querySelectorAll(".gist-picklist__item")).toHaveLength(0);
  });

  it("Unknown username is reported", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    openUsername(page);
    page.type("gist-username-input", "ghost-user");
    page.click("gist-username-import");
    await page.idle();

    // Assert
    expect(page.toasts()).toEqual(["That doesn't look like a valid GitHub username."]);
  });

  it("No importable gists is reported", async () => {
    // Arrange
    world.users.set("octocat", [{ id: "x", files: { "a.js": { filename: "a.js", type: "text/javascript" } } }]);
    const page = await openBoard();

    // Act
    openUsername(page);
    page.type("gist-username-input", "octocat");
    page.click("gist-username-import");
    await page.idle();

    // Assert
    expect(page.toasts()).toEqual(["That user has no gist with a .txt file to import."]);
  });

  it("Discovery request failure is reported", async () => {
    // Arrange
    world.users.set("octocat", { status: 403 });
    const page = await openBoard();

    // Act
    openUsername(page);
    page.type("gist-username-input", "octocat");
    page.click("gist-username-import");
    await page.idle();

    // Assert
    expect(page.toasts()).toEqual(["GitHub rate limit reached — try again in a few minutes."]);
  });

  it("Username survives a reload: the field is prefilled from storage", async () => {
    // Arrange
    world.users.set("octocat", listed);
    const first = await openBoard();
    openUsername(first);
    first.type("gist-username-input", "octocat");
    first.click("gist-username-import");
    await first.idle();

    // Act
    const second = await openBoard({ storage: { "gistUser.v1": first.window.localStorage.getItem("gistUser.v1")! } });

    // Assert
    openUsername(second);
    expect(second.$<HTMLInputElement>("gist-username-input").value).toBe("octocat");
  });

  it("New username replaces the stored one", async () => {
    // Arrange
    world.users.set("octocat", listed);
    world.users.set("hubot", listed);
    const page = await openBoard({ storage: { "gistUser.v1": "octocat" } });

    // Act
    openUsername(page);
    page.type("gist-username-input", "hubot");
    page.click("gist-username-import");
    await page.idle();

    // Assert
    expect(page.window.localStorage.getItem("gistUser.v1")).toBe("hubot");
  });

  it("a failed lookup does not overwrite the remembered username", async () => {
    // Arrange
    const page = await openBoard({ storage: { "gistUser.v1": "octocat" } });

    // Act
    openUsername(page);
    page.type("gist-username-input", "nobody");
    page.click("gist-username-import");
    await page.idle();

    // Assert
    expect(page.window.localStorage.getItem("gistUser.v1")).toBe("octocat");
  });
});

const tmdbLink = (n: number, type: "movie" | "tv" = "movie") => `https://www.themoviedb.org/${type}/${1000 + n}`;

describe("paste a TMDB link", () => {
  it("Valid TMDB link creates a card once resolved: TMDB link creates the same card as the IMDb link, identified by its IMDb id", async () => {
    // Arrange
    knownMovies(1, 1);
    const page = await openBoard();

    // Act
    page.paste(tmdbLink(1));
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(1)]);
    expect(cardView(page.card(imdbId(1))).title).toBe("Movie 1");
    expect(world.to("api.themoviedb.org").map((u) => u.pathname)).toContain("/3/movie/1001/external_ids");
    expect(page.toasts()).toEqual(["Added 1 movie"]);
    expect(page.stored<Array<{ id: string }>>(KEYS.board)?.map((m) => m.id)).toEqual([imdbId(1)]);
  });

  it("a TMDB tv link resolves through the tv endpoint", async () => {
    // Arrange
    world.tmdb.set(imdbId(5), { tmdbId: 1396, mediaType: "tv", title: "Breaking Bad", year: 2008 });
    const page = await openBoard();

    // Act
    page.paste("https://www.themoviedb.org/tv/1396-breaking-bad");
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(5)]);
    expect(world.to("api.themoviedb.org").map((u) => u.pathname)).toContain("/3/tv/1396/external_ids");
  });

  it("slug and locale links create the same card", async () => {
    // Arrange
    knownMovies(1, 1);
    const page = await openBoard();

    // Act
    page.paste("https://www.themoviedb.org/es/movie/1001-algo?language=es-ES");
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(1)]);
  });

  it("TMDB and IMDb links are duplicates of each other: IMDb first", async () => {
    // Arrange
    knownMovies(1, 1);
    const page = await openBoard();
    page.paste(imdbLink(1));
    await page.idle();

    // Act
    page.paste(tmdbLink(1));
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(1)]);
    expect(page.toasts().at(-1)).toBe("That movie is already on the board.");
  });

  it("TMDB and IMDb links are duplicates of each other: TMDB first", async () => {
    // Arrange
    knownMovies(1, 1);
    const page = await openBoard();
    page.paste(tmdbLink(1));
    await page.idle();

    // Act
    page.paste(imdbLink(1));
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(1)]);
    expect(page.toasts().at(-1)).toBe("That movie is already on the board.");
  });

  it("Title without an IMDb id is rejected with its own message", async () => {
    // Arrange
    world.externalIds.set("movie-77", null);
    const page = await openBoard();

    // Act
    page.paste("https://www.themoviedb.org/movie/77");
    await page.idle();

    // Assert
    expect(page.cards()).toHaveLength(0);
    expect(page.toasts().at(-1)).toBe("That TMDB title has no IMDb id, so it can't be added.");
  });

  it("Resolution failure is reported: a 404 and a 500 leave the board unchanged", async () => {
    // Arrange
    knownMovies(1, 1);
    world.externalIds.set("movie-404", { status: 404 });
    world.externalIds.set("movie-500", { status: 500 });
    const page = await openBoard();
    page.paste(imdbLink(1));
    await page.idle();

    // Act
    page.paste("https://www.themoviedb.org/movie/404");
    await page.idle();
    page.paste("https://www.themoviedb.org/movie/500");
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(1)]);
    expect(page.toasts().slice(-2)).toEqual(["Could not resolve that TMDB link — try again later.", "Could not resolve that TMDB link — try again later."]);
  });

  it("Resolution failure is reported: a timeout leaves the board unchanged", async () => {
    // Arrange
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const hang = ((_url: unknown, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        })) as typeof fetch;
      const page = await openBoard({ mount: { fetch: hang } });

      // Act
      page.paste("https://www.themoviedb.org/movie/1001");
      await vi.advanceTimersByTimeAsync(10_000);
      await page.idle();

      // Assert
      expect(page.cards()).toHaveLength(0);
      expect(page.toasts().at(-1)).toBe("Could not resolve that TMDB link — try again later.");
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows progress and disables the button while resolving", async () => {
    // Arrange
    knownMovies(1, 1);
    server.use(
      http.get("https://api.themoviedb.org/3/movie/1001/external_ids", async ({ request }) => {
        await delay(40);
        return HttpResponse.json(respond(new URL(request.url)).json as never);
      }),
    );
    const page = await openBoard();

    // Act
    page.paste(tmdbLink(1));
    const during = { toasts: page.toasts(), disabled: page.$<HTMLButtonElement>("adder-add").disabled };
    await page.idle();

    // Assert
    expect(during).toEqual({ toasts: ["Resolving TMDB links…"], disabled: true });
    expect(page.$<HTMLButtonElement>("adder-add").disabled).toBe(false);
    expect(page.toasts()).toEqual(["Added 1 movie"]);
  });

  it("a mixed batch keeps file order and reports one summary", async () => {
    // Arrange
    knownMovies(1, 4);
    const page = await openBoard();

    // Act
    page.paste([tmdbLink(3), imdbLink(1), tmdbLink(2), imdbLink(4), imdbLink(1)].join("\n"));
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(3), imdbId(1), imdbId(2), imdbId(4)]);
    expect(page.toasts()).toEqual(["Added 4 movies · 1 duplicate"]);
  });

  it("IMDb-only text stays synchronous: the card exists before any await", async () => {
    // Arrange
    knownMovies(1, 1);
    const page = await openBoard();

    // Act
    page.paste(imdbLink(1));
    const immediately = ids(page);
    await page.idle();

    // Assert
    expect(immediately).toEqual([imdbId(1)]);
    expect(world.to("api.themoviedb.org").filter((u) => u.pathname.endsWith("/external_ids"))).toHaveLength(0);
  });
});

describe("a keyless build", () => {
  it("Keyless build rejects a TMDB link and makes no TMDB request", async () => {
    // Arrange
    knownMovies(1, 1);
    const page = await openBoard({ tmdbKey: "" });

    // Act
    page.paste(tmdbLink(1));
    await page.idle();

    // Assert
    expect(page.cards()).toHaveLength(0);
    expect(page.toasts()).toEqual(["TMDB links need a TMDB key, and this build has none. Paste an IMDb link instead."]);
    expect(world.to("api.themoviedb.org")).toHaveLength(0);
  });

  it("Keyless build still accepts IMDb links", async () => {
    // Arrange
    world.imdb.set(imdbId(1), { title: "Movie 1", year: 2000 });
    const page = await openBoard({ tmdbKey: "" });

    // Act
    page.paste(imdbLink(1));
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(1)]);
    expect(cardView(page.card(imdbId(1))).title).toBe("Movie 1");
    expect(world.to("api.themoviedb.org")).toHaveLength(0);
  });
});

describe("TMDB links on every add path", () => {
  it("Mixed text imports in order from a gist URL, with one summary and none invalid", async () => {
    // Arrange
    knownMovies(1, 4);
    world.gists.set(GIST_ID, textGist([imdbLink(2), tmdbLink(1), imdbLink(4), tmdbLink(3)].join("\n")));
    const page = await openBoard();

    // Act
    page.type("gist-input", `https://gist.github.com/octocat/${GIST_ID}`);
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(2), imdbId(1), imdbId(4), imdbId(3)]);
    expect(page.toasts().at(-1)).toBe("Imported movies.txt: Added 4 movies");
  });

  it("a bare gist id imports TMDB links too", async () => {
    // Arrange
    knownMovies(1, 2);
    world.gists.set(GIST_ID, textGist(`${tmdbLink(1)}\n${tmdbLink(2)}`));
    const page = await openBoard();

    // Act
    page.type("gist-input", GIST_ID);
    page.press("gist-input", "Enter");
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(1), imdbId(2)]);
  });

  it("a gist chosen from the username picklist imports TMDB links too", async () => {
    // Arrange
    knownMovies(1, 2);
    world.users.set("octocat", [
      { id: OTHER_ID, description: "Movie night", created_at: "2025-01-01T00:00:00Z", files: { "m.txt": { filename: "m.txt", type: "text/plain" } } },
    ]);
    world.gists.set(OTHER_ID, textGist(`${tmdbLink(2)}\n${imdbLink(1)}`));
    const page = await openBoard();

    // Act
    openUsername(page);
    page.type("gist-username-input", "octocat");
    page.click("gist-username-import");
    await page.idle();
    page.click(page.document.querySelector(".gist-picklist__item")!);
    await page.idle();

    // Assert
    expect(ids(page)).toEqual([imdbId(2), imdbId(1)]);
  });

  it("Summary counts both link kinds: added, duplicate, invalid, and skipped", async () => {
    // Arrange
    knownMovies(1, 11);
    world.externalIds.set("movie-77", null);
    const text = [
      imdbLink(1),
      tmdbLink(1),
      "https://www.themoviedb.org/movie/77",
      "not a link",
      ...[2, 3, 4, 5, 6, 7, 8].map((n) => tmdbLink(n)),
      imdbLink(9),
      tmdbLink(10),
    ].join("\n");
    world.gists.set(GIST_ID, textGist(text));
    const page = await openBoard();

    // Act
    page.type("gist-input", GIST_ID);
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(page.cards()).toHaveLength(9);
    expect(page.toasts().at(-1)).toBe("Imported movies.txt: Added 9 movies · 1 duplicate · 2 invalid · 1 skipped (board full)");
  });

  it("Board limit applies to TMDB links: a full board rejects a new link", async () => {
    // Arrange
    knownMovies(1, 10);
    const page = await openBoard();
    page.paste(links(1, 9));
    await page.idle();
    world.gists.set(GIST_ID, textGist(tmdbLink(10)));

    // Act
    page.type("gist-input", GIST_ID);
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(page.cards()).toHaveLength(9);
    expect(page.toasts().at(-1)).toBe("Imported movies.txt: 1 skipped (board full)");
  });

  it("Resolution stays within the request budget: bounded concurrency and one request per link", async () => {
    // Arrange
    knownMovies(1, 6);
    let active = 0;
    let peak = 0;
    server.use(
      http.get("https://api.themoviedb.org/3/:type/:id/external_ids", async ({ request }) => {
        active += 1;
        peak = Math.max(peak, active);
        await delay(15);
        active -= 1;
        return HttpResponse.json(respond(new URL(request.url)).json as never);
      }),
    );
    world.gists.set(GIST_ID, textGist([1, 2, 3, 4, 5, 6].map((n) => tmdbLink(n)).join("\n")));
    const page = await openBoard();

    // Act
    page.type("gist-input", GIST_ID);
    page.click("gist-import");
    await page.idle();

    // Assert
    const lookups = world.to("api.themoviedb.org").filter((u) => u.pathname.endsWith("/external_ids"));
    expect(page.cards()).toHaveLength(6);
    expect(lookups).toHaveLength(6);
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThanOrEqual(3);
  });
});

describe("the link inputs say which links they accept", () => {
  it("Input advertises both link kinds in its label and placeholder", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    const label = page.document.querySelector("label[for='imdb-input']")?.textContent ?? "";
    const placeholder = page.$<HTMLInputElement>("imdb-input").placeholder;

    // Assert
    expect(label).toMatch(/IMDb/);
    expect(label).toMatch(/TMDB/);
    expect(placeholder).toMatch(/IMDb/);
    expect(placeholder).toMatch(/TMDB/);
  });
});
