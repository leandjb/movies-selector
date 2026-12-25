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
    const heading = await session.page.locator("h1").textContent();
    await session.close();

    // Assert
    expect(response?.status()).toBe(200);
    expect(title).toBe("Movie Shortlist — Vote for tonight");
    expect(heading).toBe("Tonight's Movie Shortlist");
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
});
