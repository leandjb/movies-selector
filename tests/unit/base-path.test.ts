import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { inject, describe, expect, it } from "vitest";
import { walk } from "../support/files";
import { outsideBase, urlsIn } from "../support/html";

const BASE = "/movies-selector/";
const root = () => join(inject("builtSite"), "movies-selector");

describe("built site under the repository base path", () => {
  it("Internal links stay under the base: no root-absolute href or src points outside /movies-selector/", () => {
    // Arrange
    const pages = walk(root(), (n) => n.endsWith(".html"));

    // Act
    const offenders = pages.flatMap((file) => outsideBase(readFileSync(file, "utf8"), BASE).map((url) => `${file.replace(root(), "")}: ${url}`));

    // Assert
    expect(pages.length).toBeGreaterThanOrEqual(2);
    expect(offenders).toEqual([]);
  });

  it("flags a root-absolute link that would escape the base, and accepts relative, external, and based ones", () => {
    // Arrange
    const html = [
      '<a href="/movie/?id=tt1">bad</a>',
      '<img src="/logo.svg">',
      '<a href="/movies-selector/ok/">ok</a>',
      '<a href="movie/">relative</a>',
      '<a href="https://example.com/x">external</a>',
      '<a href="//cdn.example.com/x">protocol-relative</a>',
    ].join("\n");

    // Act
    const offenders = outsideBase(html, BASE);

    // Assert
    expect(offenders).toEqual(["/movie/?id=tt1", "/logo.svg"]);
  });

  it("emits both pages: the board and the details route", () => {
    // Arrange
    const expected = ["index.html", "movie/index.html"];

    // Act
    const missing = expected.filter((f) => !existsSync(join(root(), f)));

    // Assert
    expect(missing).toEqual([]);
  });

  it("references its stylesheet and favicon under the base", () => {
    // Arrange
    const html = readFileSync(join(root(), "index.html"), "utf8");

    // Act
    const urls = urlsIn(html);

    // Assert
    expect(urls.some((u) => u.startsWith(`${BASE}_astro/`) && u.endsWith(".css"))).toBe(true);
    expect(urls).toContain(`${BASE}favicon.svg`);
  });

  it("links the board page's Details route and brand home under the base", () => {
    // Arrange
    const details = readFileSync(join(root(), "movie/index.html"), "utf8");

    // Act
    const urls = urlsIn(details);

    // Assert
    expect(urls.filter((u) => u === BASE).length).toBeGreaterThanOrEqual(2);
  });

  it("movie compatibility output contains only a base-safe redirect fallback", () => {
    // Arrange
    const source = readFileSync(join(process.cwd(), "src/pages/movie/index.astro"), "utf8");
    const built = readFileSync(join(root(), "movie/index.html"), "utf8");

    // Act
    const found = {
      sourceRedirect: source.includes("window.location.replace") || source.includes("location.replace"),
      sourceNoDetails: !source.includes("DetailsTmdb") &&
        !source.includes("DetailsImdb") &&
        !source.includes("WatchAvailability"),
      builtNoDetailsUi: !built.includes("details-sections") &&
        !built.includes("details-add") &&
        !built.includes("Details views"),
      fallbackUnderBase: built.includes(`${BASE}?`) || built.includes(`href="${BASE}"`) || built.includes(`href="${BASE}`),
    };

    // Assert
    expect(found).toEqual({
      sourceRedirect: true,
      sourceNoDetails: true,
      builtNoDetailsUi: true,
      fallbackUnderBase: true,
    });
  });
});
