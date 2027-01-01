import { describe, expect, it } from "vitest";
import BaseLayout from "../../src/layouts/BaseLayout.astro";
import RotateLandscape from "../../src/components/RotateLandscape.astro";
import { LayoutModeController } from "../../src/scripts/layout-mode-controller";
import { loadPage, renderAstro } from "../support/render";

describe("Astro render support", () => {
  it("renders BaseLayout with its slot and navbar into a JSDOM window", async () => {
    // Arrange
    const html = await renderAstro(BaseLayout, { props: { title: "Smoke" }, slots: { default: "<p id='inside'>hello</p>" } });

    // Act
    const { document } = loadPage(html).window;

    // Assert
    expect(document.querySelector("#inside")?.textContent).toBe("hello");
    expect(document.querySelector("header.site-head")).not.toBeNull();
    expect(document.querySelector("footer")).toBeNull();
    expect(document.querySelector('link[rel="icon"]')?.getAttribute("href")).toBe("/movies-selector/favicon.svg");
  });

  it("shows the upright notice in short landscape mode", async () => {
    // Arrange
    const noticeHtml = await renderAstro(RotateLandscape);
    const { window } = loadPage(`<main id="board-shell"></main>${noticeHtml}`);
    Object.defineProperties(window, {
      innerWidth: { configurable: true, value: 844 },
      innerHeight: { configurable: true, value: 390 },
    });
    const shell = window.document.getElementById("board-shell") as HTMLElement;
    const notice = window.document.getElementById("rotate-landscape") as HTMLElement;

    // Act
    const controller = new LayoutModeController({
      window: window as unknown as Window,
      shell,
      notice,
    });

    // Assert
    expect(controller.mode).toBe("upright-notice");
    expect(shell.dataset.layout).toBe("upright-notice");
    expect(shell.hidden).toBe(true);
    expect(notice.hidden).toBe(false);
    expect(notice.textContent).toContain("Turn your phone upright to use the board.");
  });
});
