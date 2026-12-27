import { beforeAll, describe, expect, it } from "vitest";
import IndexPage from "../../src/pages/index.astro";
import { loadPage, renderAstro } from "../support/render";

/** Every id the board controller, the tests, and the accessibility suite rely on (design D2 and the preserved contract). */
const REQUIRED_IDS = [
  "movie-grid",
  "show-winner",
  "winner-modal",
  "budget-value",
  "adder-form",
  "gist-import",
  "toast-region",
  "board-count-chip",
  "readiness-live",
  "clear-all",
  "budget-minus",
  "budget-plus",
  "imdb-input",
  "adder-add",
  "gist-input",
  "gist-picklist",
  "winner-hero",
  "winner-rows",
  "movie-card-template",
  "board-shell",
];

let document: Document;
beforeAll(async () => {
  document = loadPage(await renderAstro(IndexPage)).window.document;
});

describe("board page DOM contract", () => {
  it("removes the footer and preserves attribution in head metadata", () => {
    // Arrange
    const head = document.head;

    // Act
    const footerContract = {
      footer: document.querySelector("footer"),
      dataCredits: document.querySelector("#data-credits-button"),
      attribution: document.querySelector("#attribution"),
    };
    const metadataContract = {
      application: head.querySelector('meta[name="application-name"]')?.getAttribute("content"),
      author: head.querySelector('meta[name="author"]')?.getAttribute("content"),
      copyright: head.querySelector('meta[name="copyright"]')?.getAttribute("content"),
      source: head.querySelector('meta[name="data-source"]')?.getAttribute("content"),
    };

    // Assert
    expect(footerContract).toEqual({
      footer: null,
      dataCredits: null,
      attribution: null,
    });
    expect(metadataContract).toEqual({
      application: "The Shortlist",
      author: "leandjb",
      copyright: "Copyright 2026 leandjb",
      source: "TMDB; IMDb",
    });
  });

  it("names the board without a visible heading and removes progress presentation", () => {
    // Arrange
    const board = document.querySelector("#board-shell")!;

    // Act
    const shellContract = {
      visibleHeading: document.querySelector("#board-title"),
      accessibleName: board.getAttribute("aria-label"),
      progressbar: document.querySelector('[role="progressbar"]'),
      fill: document.querySelector("#budget-bar"),
    };

    // Assert
    expect(shellContract).toEqual({
      visibleHeading: null,
      accessibleName: "Movie shortlist",
      progressbar: null,
      fill: null,
    });
  });

  it("owns budget controls directly in the top bar and removes the budget modal", () => {
    // Arrange
    const header = document.querySelector("header.site-head")!;

    // Act
    const topBudget = ["#budget-minus", "#budget-value", "#budget-plus"].every(
      (selector) => header.querySelector(selector) !== null,
    );
    const modalRemoved = document.querySelector("#budget-modal") === null;

    // Assert
    expect(topBudget).toBe(true);
    expect(modalRemoved).toBe(true);
  });

  it("renders every required element id exactly once", () => {
    // Arrange
    const ids = REQUIRED_IDS;

    // Act
    const counts = ids.map((id) => [id, document.querySelectorAll(`[id="${id}"]`).length] as const);

    // Assert
    expect(counts.filter(([, n]) => n !== 1)).toEqual([]);
  });

  it("Navbar holds brand, count, budget, and reveal with one status bar", () => {
    // Arrange
    const header = document.querySelector("header.site-head")!;
    const shell = document.querySelector(".board-shell")!;

    // Act
    const found = ["a.brand", "#board-count-chip", "#budget-minus", "#budget-value", "#budget-plus", "#show-winner"].map((s) => header.querySelector(s) !== null);
    const competingStatus = shell.querySelector(".board-shell__status") !== null;
    const winner = document.querySelector<HTMLButtonElement>("#show-winner")!;
    const readinessContract = {
      controls: document.querySelectorAll("#show-winner").length,
      wrapper: document.querySelector("#readiness"),
      childStatus: document.querySelector("#readiness-status"),
      text: winner.textContent?.trim(),
      disabled: winner.disabled,
    };

    // Assert
    expect(found).toEqual([true, true, true, true, true, true]);
    expect(competingStatus).toBe(false);
    expect(readinessContract).toEqual({
      controls: 1,
      wrapper: null,
      childStatus: null,
      text: "4 votes left",
      disabled: true,
    });
    expect(document.querySelector("a.brand")?.textContent?.replace(/\s+/g, " ").trim()).toBe("Shortlist");
  });

  it("Board shell uses status and command rails: Hero column stacks the three controls", () => {
    // Arrange
    const shell = document.querySelector(".board-shell")!;

    // Act
    const zones = ["#add-movies", "#rail-details", "#clear-all"].map((selector) => shell.querySelector(selector) !== null);
    const oldHero = document.querySelector(".hero");

    // Assert
    expect(zones).toEqual([true, true, true]);
    expect(oldHero).toBeNull();
  });

  it("Add dialog shows only the approved main choices and keeps advanced fields hidden", () => {
    // Arrange
    const main = document.querySelector("#add-method-list")!;
    const advanced = document.querySelector("#add-screen-advanced") as HTMLElement;

    // Act
    const choices = [...main.querySelectorAll<HTMLElement>(".modal__choice")]
      .map((choice) => choice.textContent?.trim());
    const routeLabels = [...advanced.querySelectorAll<HTMLElement>(".modal__choice")]
      .map((choice) => choice.textContent?.trim());

    // Assert
    expect(choices).toEqual(["Search by title", "Advanced imports"]);
    expect(routeLabels).toEqual([
      "Paste an IMDb or TMDB link",
      "Import from GitHub username",
      "Import from a Gist URL or ID",
    ]);
    expect(advanced.hidden).toBe(true);
    expect(document.querySelector("#imdb-input")?.closest("[hidden]")).not.toBeNull();
  });

  it("Add routes have no visible Back controls and modal surfaces share x Close controls", () => {
    // Arrange
    const visibleBackIds = [
      "advanced-back",
      "title-search-back",
      "link-back",
      "username-back",
      "gist-back",
    ];
    const modalIds = ["add-modal", "winner-modal", "clear-modal"];

    // Act
    const visibleBacks = visibleBackIds
      .map((id) => document.getElementById(id))
      .filter((control): control is HTMLElement => control !== null && !control.hidden);
    const closes = modalIds.map((id) => ({
      text: document.querySelector(`#${id} .modal__x`)?.textContent?.trim(),
      label: document.querySelector(`#${id} .modal__x`)?.getAttribute("aria-label"),
    }));

    // Assert
    expect(visibleBacks).toEqual([]);
    expect(closes).toEqual([
      { text: "x", label: "Close add movies" },
      { text: "x", label: "Close the results" },
      { text: "x", label: "Close clear board" },
    ]);
  });

  it("Details exposes hidden D-pad guidance and labels the panel relationship", () => {
    // Arrange
    const panel = document.getElementById("details-panel")!;
    const guidanceId = panel.getAttribute("aria-describedby");

    // Act
    const guidance = guidanceId ? document.getElementById(guidanceId) : null;
    const copy = guidance?.textContent?.replace(/\s+/g, " ").trim();

    // Assert
    expect(guidance?.classList.contains("sr-only")).toBe(true);
    expect(copy).toBe("Use Down to enter the active body. Use Up, Left, or Right to return to the active tab. Use Back or Escape to move up one level.");
  });

  it("Budget renders as one capsule with no progress presentation", () => {
    // Arrange
    const capsule = document.querySelector(".budget-control .budget")!;

    // Act
    const elements = ["#budget-label", "#budget-minus", "#budget-value", "#budget-plus"].map(
      (selector) => capsule.querySelector(selector) !== null,
    );

    // Assert
    expect(elements).toEqual([true, true, true, true]);
    expect(document.querySelector('[role="progressbar"]')).toBeNull();
  });

  it("Clear all sits at the board edge in the right bottom rail and Clear all remains secondary; it is disabled while empty", () => {
    // Arrange
    const rail = document.querySelector(".command-rail__zone--clear")!;

    // Act
    const clear = rail.querySelector("#clear-all");

    // Assert
    expect(clear).not.toBeNull();
    expect(clear).toHaveProperty("disabled", true);
    expect(document.querySelector(".board-shell__status")).toBeNull();
  });

  it("Board attribution remains represented in head metadata", () => {
    // Arrange
    const application = document.head.querySelector('meta[name="application-name"]')?.getAttribute("content");
    const author = document.head.querySelector('meta[name="author"]')?.getAttribute("content");
    const copyright = document.head.querySelector('meta[name="copyright"]')?.getAttribute("content");
    const source = document.head.querySelector('meta[name="data-source"]')?.getAttribute("content");

    // Act
    const structured = document.head.querySelector('script[type="application/ld+json"]')?.textContent;

    // Assert
    expect([application, author, copyright, source]).toEqual([
      "The Shortlist",
      "leandjb",
      "Copyright 2026 leandjb",
      "TMDB; IMDb",
    ]);
    expect(structured).toContain("cors.dev");
  });

  it("exposes accessible names for the modals, the cards template, and the live regions", () => {
    // Arrange
    const dialogs = [...document.querySelectorAll('[role="dialog"]')];

    // Act
    const named = dialogs.map((d) => d.getAttribute("aria-labelledby")).map((id) => document.getElementById(id!)?.textContent);

    // Assert
    expect(named).toEqual(["Add movies", "Tonight's winner", "Erase everything?"]);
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
