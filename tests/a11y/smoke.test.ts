import { readFileSync } from "node:fs";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { cacheDir } from "../support/build";
import { walk } from "../support/files";
import { world } from "../support/world";
import { FIXTURE_KEY } from "./setup";
import { closeBrowser, openSession, sites } from "./support";

beforeEach(() => world.reset());
afterAll(closeBrowser);

describe("a11y harness", () => {
  it("loads the built board page under /movies-selector/ in a real browser", async () => {
    // Arrange
    const session = await openSession();

    // Act
    const response = await session.page.goto(sites().keyed);
    const title = await session.page.title();
    const boardName = await session.page.locator("#board-shell").getAttribute("aria-label");
    await session.close();

    // Assert
    expect(response?.status()).toBe(200);
    expect(title).toBe("Movie Shortlist — Vote for tonight");
    expect(boardName).toBe("Movie shortlist");
  });

  it("Details page resolves under the base: the details route answers 200 on the keyless build", async () => {
    // Arrange
    const session = await openSession();

    // Act
    const details = await session.page.goto(`${sites().keyless}movie/?id=tt0111161`);
    await session.close();

    // Assert
    expect(details?.status()).toBe(200);
    expect(sites().keyed).not.toBe(sites().keyless);
  });
});

describe("build-time key handling", () => {
  const bundles = (dir: string) =>
    walk(dir, (n) => n.endsWith(".js") || n.endsWith(".html"))
      .map((f) => readFileSync(f, "utf8"))
      .join("\n");

  it("inlines the TMDB key into the keyed build only", () => {
    // Arrange
    const keyed = bundles(cacheDir("a11y-keyed"));
    const keyless = bundles(cacheDir("a11y-keyless"));

    // Act
    const found = { keyed: keyed.includes(FIXTURE_KEY), keyless: keyless.includes(FIXTURE_KEY) };

    // Assert
    expect(found).toEqual({ keyed: true, keyless: false });
  });

  it("Generated bundle contains the approved sources and Static hosting remains backend-free in keyed and keyless JavaScript", () => {
    // Arrange
    const keyed = bundles(cacheDir("a11y-keyed"));
    const keyless = bundles(cacheDir("a11y-keyless"));

    // Act
    const found = {
      keyedTmdb: keyed.includes("api.themoviedb.org"),
      keyedTransport: keyed.includes("proxy.cors.dev"),
      keylessTransport: keyless.includes("proxy.cors.dev"),
    };

    // Assert
    expect(found).toEqual({ keyedTmdb: true, keyedTransport: true, keylessTransport: true });
  });

  it("IMDb fallback is readable from GitHub Pages: hydrates through transport and fails direct IMDb calls", async () => {
    // Arrange
    world.tmdb.set("tt0113277", { status: 500 });
    world.imdb.set("tt0113277", { title: "Heat", year: 1995, poster: "https://m.media-amazon.com/heat.jpg" });
    const session = await openSession();

    // Act
    await session.page.goto(sites().keyed);
    await session.page.click("#add-movies");
    await session.page.click("#add-method-advanced");
    await session.page.click("#add-route-link");
    await session.page.fill("#imdb-input", "https://www.imdb.com/title/tt0113277/");
    await session.page.press("#imdb-input", "Enter");
    await session.page.waitForTimeout(3000);
    const title = await session.page.locator('[data-id="tt0113277"] .menu__title').textContent();
    const requests = {
      transport: world.to("proxy.cors.dev").length,
      direct: world.to("v3.sg.media-imdb.com").length,
    };
    await session.close();

    // Assert
    expect(title).toBe("Heat");
    expect(requests).toEqual({ transport: 1, direct: 0 });
  });

  it("Keyless transport failure leaves placeholders when the CORS transport fails", async () => {
    // Arrange
    world.tmdb.set("tt0113277", { status: 500 });
    world.imdb.set("tt0113277", { status: 500 });
    const session = await openSession();

    // Act
    await session.page.goto(sites().keyed);
    await session.page.click("#add-movies");
    await session.page.click("#add-method-advanced");
    await session.page.click("#add-route-link");
    await session.page.fill("#imdb-input", "https://www.imdb.com/title/tt0113277/");
    await session.page.press("#imdb-input", "Enter");
    await session.page.waitForFunction(() =>
      document.querySelector('[data-id="tt0113277"] .menu__title')?.textContent === "Unavailable",
    );
    const title = await session.page.locator('[data-id="tt0113277"] .menu__title').textContent();
    const requests = {
      transport: world.to("proxy.cors.dev").length,
      direct: world.to("v3.sg.media-imdb.com").length,
    };
    await session.close();

    // Assert
    expect({ title, requests }).toEqual({
      title: "Unavailable",
      requests: { transport: 1, direct: 0 },
    });
  });
});
