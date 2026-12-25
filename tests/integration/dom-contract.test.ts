import { beforeAll, describe, expect, it } from "vitest";
import IndexPage from "../../src/pages/index.astro";
import { loadPage, renderAstro } from "../support/render";

/** Every id the board controller, the tests, and the accessibility suite rely on (design D2 and the preserved contract). */
const REQUIRED_IDS = [
  "movie-grid",
  "show-winner",
  "winner-modal",
  "clear-modal",
  "budget-value",
  "budget-progress",
  "adder-form",
  "gist-import",
  "toast-region",
  "board-count-chip",
  "votes-pill",
  "votes-pill-label",
  "clear-all",
  "board-note",
  "budget-minus",
  "budget-plus",
  "budget-bar",
  "budget-remaining",
  "imdb-input",
  "adder-add",
  "gist-input",
  "gist-picklist",
  "clear-confirm",
  "clear-modal-count",
  "winner-hero",
  "winner-rows",
  "movie-card-template",
];

let document: Document;
beforeAll(async () => {
  document = loadPage(await renderAstro(IndexPage)).window.document;
});

describe("board page DOM contract", () => {
  it("renders every required element id exactly once", () => {
    // Arrange
    const ids = REQUIRED_IDS;

    // Act
    const counts = ids.map((id) => [id, document.querySelectorAll(`[id="${id}"]`).length] as const);

    // Assert
    expect(counts.filter(([, n]) => n !== 1)).toEqual([]);
  });

  it("Navbar holds brand, count, pill, and reveal", () => {
    // Arrange
    const header = document.querySelector("header.site-head")!;

    // Act
    const found = ["a.brand", "#board-count-chip", "#votes-pill", "#show-winner"].map((s) => header.querySelector(s) !== null);

    // Assert
    expect(found).toEqual([true, true, true, true]);
    expect(document.getElementById("show-winner")).toHaveProperty("disabled", true);
  });

  it("Hero column stacks the three controls: budget, add by link, and gist import", () => {
    // Arrange
    const tools = document.querySelector(".hero__tools")!;

    // Act
    const kickers = [...tools.querySelectorAll(".ctl__kicker")].map((n) => n.textContent);

    // Assert
    expect(kickers).toEqual(["Number of persons", "Import by IMDb or TMDB link", "Import from GitHub gist"]);
  });

  it("Budget progress is visible as a labelled progress bar", () => {
    // Arrange
    const bar = document.getElementById("budget-progress")!;

    // Act
    const attrs = ["role", "aria-label", "aria-valuemin", "aria-valuemax", "aria-valuenow"].map((a) => bar.getAttribute(a));

    // Assert
    expect(attrs).toEqual(["progressbar", "Votes given", "0", "10", "0"]);
  });

  it("Clear all sits at the board edge, in the board tools row, disabled while empty", () => {
    // Arrange
    const tools = document.querySelector(".board__tools")!;

    // Act
    const clear = tools.querySelector("#clear-all");

    // Assert
    expect(clear).not.toBeNull();
    expect(clear).toHaveProperty("disabled", true);
    expect(tools.querySelector(".board__headline #board-note")).not.toBeNull();
  });

  it("Board and details pages disclose the transport and Disclosure does not claim provider ownership: Attribution is present", () => {
    // Arrange
    const attribution = document.getElementById("attribution")!;

    // Act
    const text = attribution.textContent!.replace(/\s+/g, " ");
    const logo = attribution.querySelector("img");

    // Assert
    expect(text).toContain("This product uses the TMDB API but is not endorsed or certified by TMDB");
    expect(text).toContain("IMDb");
    expect(text).toContain("cors.dev");
    expect(text).toContain("CORS transport");
    expect(text).not.toContain("cors.dev supplies");
    expect(text).not.toContain("cors.dev owns");
    expect(logo?.getAttribute("src")).toBe("/movies-selector/tmdb-logo.svg");
    expect(attribution.querySelector('a[href="https://www.imdb.com/"]')?.textContent).toBe("IMDb");
  });

  it("exposes accessible names for the modals, the cards template, and the live regions", () => {
    // Arrange
    const dialogs = [...document.querySelectorAll('[role="dialog"]')];

    // Act
    const named = dialogs.map((d) => d.getAttribute("aria-labelledby")).map((id) => document.getElementById(id!)?.textContent);

    // Assert
    expect(named).toEqual(["Erase everything?", "Tonight's winner"]);
    expect(document.getElementById("toast-region")?.getAttribute("aria-live")).toBe("polite");
    expect(document.querySelector("#movie-card-template")?.tagName).toBe("TEMPLATE");
  });

  it("builds internal links under the site base", () => {
    // Arrange
    const links = [...document.querySelectorAll("a[href], link[href], img[src]")];

    // Act
    const internal = links
      .map((el) => el.getAttribute("href") ?? el.getAttribute("src") ?? "")
      .filter((u) => u.startsWith("/"));

    // Assert
    expect(internal.length).toBeGreaterThan(0);
    expect(internal.every((u) => u.startsWith("/movies-selector/"))).toBe(true);
  });
});
