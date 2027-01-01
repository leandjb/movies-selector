import { readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

interface CssBlock {
  selectors: string[];
  declarations: Record<string, string>;
}

function astroMarkup(file: string): string {
  return readFileSync(join(ROOT, file), "utf8")
    .replace(/^---[\s\S]*?---\s*/m, "")
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<\/?[A-Z][A-Za-z0-9]*\b[^>]*\/?>/g, "");
}

const componentMarkup = [
  "src/components/Navbar.astro",
  "src/components/BudgetControl.astro",
  "src/components/BoardShell.astro",
  "src/components/CommandRail.astro",
  "src/components/DetailsPanel.astro",
  "src/components/AddModal.astro",
  "src/components/WinnerModal.astro",
  "src/components/ClearModal.astro",
  "src/components/ToastRegion.astro",
].map(astroMarkup).join("\n") + `
  <a class="details-panel__source" href="#">Source</a>
  <a class="details-panel__trailer" href="#">Watch trailer</a>
  <button class="provider-chip" type="button">Provider</button>
  <button class="watch-availability__country-control" type="button">Country</button>
  <button class="watch-availability__retry" type="button">Retry</button>
  <span class="details-panel__duration-chip">2h</span>
  <span class="details-panel__genre-chip">Drama</span>
`;
const document = new JSDOM(`<body>${componentMarkup}</body>`).window.document;

function cssBlocks(file: string): CssBlock[] {
  // Arrange
  const css = readFileSync(join(ROOT, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const blocks: CssBlock[] = [];

  // Act
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = match[1]!.split(",").map((selector) => selector.trim().replace(/:[\w-]+(?:\([^)]*\))?/g, ""));
    const declarations: Record<string, string> = {};
    for (const declaration of match[2]!.split(";")) {
      const colon = declaration.indexOf(":");
      if (colon < 0) continue;
      declarations[declaration.slice(0, colon).trim()] = declaration.slice(colon + 1).trim();
    }
    blocks.push({ selectors, declarations });
  }

  // Assert
  return blocks;
}

function resolvedProperty(element: Element, property: string): string | undefined {
  // Arrange
  const blocks = [...cssBlocks("src/styles/components.css"), ...cssBlocks("src/styles/layout.css")];
  let resolved: string | undefined;

  // Act
  for (const block of blocks) {
    if (!block.selectors.some((selector) => {
      try {
        return element.matches(selector);
      } catch {
        return false;
      }
    })) continue;
    if (block.declarations[property] !== undefined) resolved = block.declarations[property];
  }

  // Assert
  return resolved;
}

describe("board control recipes", () => {
  it("uses the dark interactive recipe for rendered actions and the light informational recipe for rendered facts", () => {
    // Arrange
    const exceptions = [
      ".brand",
      ".readiness",
      ".command-rail__button--primary",
      '[aria-selected="true"]',
      ".navbar__reveal",
      ".title-search__submit",
      ".adder__add",
      ".modal__confirm",
      ".board__clear",
      ".menu__remove",
      ".details-panel__remove-button",
    ];
    const interactive = [...document.querySelectorAll("button, a[href], [role=tab], [role=option]")]
      .filter((element) => !exceptions.some((selector) => element.matches(selector)))
      .filter((element) => !(element.tagName === "BUTTON" && (element as HTMLButtonElement).disabled));
    const informational = [...document.querySelectorAll(
      ".badge, .command-rail__count, .budget__value, .details-panel__duration-chip, .details-panel__genre-chip",
    ), document.querySelector(".readiness")].filter((element): element is Element => element !== null);

    // Act
    const interactiveTokens = interactive.map((element) => ({
      selector: element.id ? `#${element.id}` : element.getAttribute("class") ?? element.tagName,
      token: resolvedProperty(element, "background"),
    }));
    const informationalTokens = informational.map((element) => ({
      selector: element.id ? `#${element.id}` : element.getAttribute("class") ?? element.tagName,
      token: resolvedProperty(element, "background"),
      tabindex: element.getAttribute("tabindex"),
      cursor: resolvedProperty(element, "cursor"),
    }));

    // Assert
    expect(interactiveTokens.filter(({ token }) => token !== "var(--well)")).toEqual([]);
    expect(informationalTokens.filter(({ token, tabindex, cursor }) =>
      token !== "var(--control-fill)" || tabindex !== null || cursor === "pointer",
    )).toEqual([]);
  });
});
