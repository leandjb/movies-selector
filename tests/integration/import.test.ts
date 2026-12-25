import { describe, expect, it } from "vitest";
import { cardView, openBoard, type BoardHarness } from "../support/board-harness";
import { imdbId, imdbLink, installNetwork, textGist, world } from "../support/msw";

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

  it("Invalid link is rejected with an error toast and creates no card", async () => {
    // Arrange
    const page = await openBoard();

    // Act
    page.paste("https://example.com/not-imdb");

    // Assert
    expect(page.cards()).toHaveLength(0);
    expect(page.toasts()).toEqual(["That doesn't look like a valid IMDb link."]);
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

  it("Fetch failure is reported for a missing gist, a rate limit, and a bad reference", async () => {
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
      "That doesn't look like a gist URL, ID, or username.",
    ]);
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
});

describe("find gists by username", () => {
  const listed = [
    { id: GIST_ID, description: "Friday picks", updated_at: "2026-01-02T00:00:00Z", files: { "movies.txt": { filename: "movies.txt", type: "text/plain" } } },
    { id: "aaaa", description: "code", files: { "a.js": { filename: "a.js", type: "application/javascript" } } },
    { id: OTHER_ID, description: "Saturday", updated_at: "2026-01-09T00:00:00Z", files: { "list.txt": { filename: "list.txt", type: "text/plain" } } },
  ];

  it("Username resolves to a gist list and Picklist shows importable gists only", async () => {
    // Arrange
    world.users.set("octocat", listed);
    const page = await openBoard();

    // Act
    page.type("gist-input", "octocat");
    page.click("gist-import");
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
    page.type("gist-input", "octocat");
    page.click("gist-import");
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
    expect(page.document.activeElement).toBe(page.$("gist-input"));
  });

  it("Chosen gist imports through the same pipeline", async () => {
    // Arrange
    knownMovies(1, 2);
    world.users.set("octocat", listed);
    world.gists.set(GIST_ID, textGist(links(1, 2), "friday.txt"));
    const page = await openBoard();
    page.type("gist-input", "octocat");
    page.click("gist-import");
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
    page.type("gist-input", "ghost-user");
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(page.toasts()).toEqual(["That doesn't look like a valid GitHub username."]);
  });

  it("No importable gists is reported", async () => {
    // Arrange
    world.users.set("octocat", [{ id: "x", files: { "a.js": { filename: "a.js", type: "text/javascript" } } }]);
    const page = await openBoard();

    // Act
    page.type("gist-input", "octocat");
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(page.toasts()).toEqual(["That user has no gist with a .txt file to import."]);
  });

  it("Discovery request failure is reported", async () => {
    // Arrange
    world.users.set("octocat", { status: 403 });
    const page = await openBoard();

    // Act
    page.type("gist-input", "octocat");
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(page.toasts()).toEqual(["GitHub rate limit reached — try again in a few minutes."]);
  });

  it("Username survives a reload: the field is prefilled from storage", async () => {
    // Arrange
    world.users.set("octocat", listed);
    const first = await openBoard();
    first.type("gist-input", "octocat");
    first.click("gist-import");
    await first.idle();

    // Act
    const second = await openBoard({ storage: { "gistUser.v1": first.window.localStorage.getItem("gistUser.v1")! } });

    // Assert
    expect(second.$<HTMLInputElement>("gist-input").value).toBe("octocat");
    expect(second.$<HTMLInputElement>("gist-input").placeholder).toBe("Username: octocat — or paste a gist URL");
  });

  it("New username replaces the stored one", async () => {
    // Arrange
    world.users.set("octocat", listed);
    world.users.set("hubot", listed);
    const page = await openBoard({ storage: { "gistUser.v1": "octocat" } });

    // Act
    page.type("gist-input", "hubot");
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(page.window.localStorage.getItem("gistUser.v1")).toBe("hubot");
  });

  it("a failed lookup does not overwrite the remembered username", async () => {
    // Arrange
    const page = await openBoard({ storage: { "gistUser.v1": "octocat" } });

    // Act
    page.type("gist-input", "nobody");
    page.click("gist-import");
    await page.idle();

    // Assert
    expect(page.window.localStorage.getItem("gistUser.v1")).toBe("octocat");
  });
});
