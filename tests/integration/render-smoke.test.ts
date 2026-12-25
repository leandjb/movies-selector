import { describe, expect, it } from "vitest";
import BaseLayout from "../../src/layouts/BaseLayout.astro";
import { loadPage, renderAstro } from "../support/render";

describe("Astro render support", () => {
  it("renders BaseLayout with its slot, navbar, and footer into a JSDOM window", async () => {
    // Arrange
    const html = await renderAstro(BaseLayout, { props: { title: "Smoke" }, slots: { default: "<p id='inside'>hello</p>" } });

    // Act
    const { document } = loadPage(html).window;

    // Assert
    expect(document.querySelector("#inside")?.textContent).toBe("hello");
    expect(document.querySelector("header.site-head")).not.toBeNull();
    expect(document.querySelector("footer.site-foot")).not.toBeNull();
    expect(document.querySelector('link[rel="icon"]')?.getAttribute("href")).toBe("/movies-selector/favicon.svg");
  });
});
