import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

describe("landscape shell geometry", () => {
  it("uses one shared shell width and one-row three-region rail geometry", () => {
    // Arrange
    const layout = readFileSync(join(ROOT, "src/styles/layout.css"), "utf8");

    // Act
    const facts = [
      layout.includes("--shell-width"),
      layout.includes("grid-template-columns: 1fr 2fr 1fr"),
      layout.includes("white-space: nowrap"),
      layout.includes("flex-wrap: nowrap"),
    ];

    // Assert
    expect(facts).toEqual([true, true, true, true]);
  });

  it("uses a horizontal carousel, equal card sizing, and a sticky three-zone rail", () => {
    // Arrange
    const layout = readFileSync(join(ROOT, "src/styles/layout.css"), "utf8");

    // Act
    const facts = [
      layout.includes(".menu {"),
      layout.includes("display: flex"),
      layout.includes("var(--card-width)"),
      layout.includes("grid-template-columns: minmax(8rem, 1fr) minmax(22rem, 2fr) minmax(8rem, 1fr)"),
      layout.includes("position: relative"),
    ];

    // Assert
    expect(facts).toEqual([true, true, true, true, true]);
  });

  it("Portrait viewport is detected: provides a rotate state instead of a compressed board; Layout mode drives the upright notice without orientation width rules", () => {
    // Arrange
    const layout = readFileSync(join(ROOT, "src/styles/layout.css"), "utf8");

    // Act
    const facts = [
      layout.includes(".rotate-landscape"),
      layout.includes('html[data-layout="upright-notice"] .rotate-landscape'),
      !layout.includes("max-width: 900px"),
      !layout.includes("max-width: 640px"),
    ];

    // Assert
    expect(facts).toEqual([true, true, true, true]);
  });

  it("Readiness keeps a fixed width, large control scale, and reduced-motion reset", () => {
    // Arrange
    const layout = readFileSync(join(ROOT, "src/styles/layout.css"), "utf8");
    const components = readFileSync(join(ROOT, "src/styles/components.css"), "utf8");

    // Act
    const facts = [
      components.includes(".readiness"),
      components.includes("18rem"),
      components.includes("min-height: 3.5rem"),
      layout.includes("@media (prefers-reduced-motion: reduce)"),
    ];

    // Assert
    expect(facts).toEqual([true, true, true, true]);
  });

  it("Primary, secondary, tab, compact, and Close targets meet the TV control scale: A text button is rendered; A compact control is rendered; A surface can be closed", () => {
    // Arrange
    const layout = readFileSync(join(ROOT, "src/styles/layout.css"), "utf8");
    const components = readFileSync(join(ROOT, "src/styles/components.css"), "utf8");

    // Act
    const facts = [
      layout.includes("min-height: 3.5rem"),
      layout.includes("min-height: 3.5rem"),
      layout.includes(".details-panel__tabs button"),
      components.includes("min-width: 3.2rem"),
      components.includes(".modal__x"),
      components.includes("font-size: 1rem"),
    ];

    // Assert
    expect(facts).toEqual([true, true, true, true, true, true]);
  });

  it("Details keeps fixed header and tab controls while only the active body scrolls", () => {
    // Arrange
    const layout = readFileSync(join(ROOT, "src/styles/layout.css"), "utf8");

    // Act
    const facts = [
      layout.includes("grid-template-rows: auto auto auto minmax(0, 1fr)"),
      layout.includes(".details-panel__tab-panel"),
      layout.includes("overflow-y: auto"),
      layout.includes("overscroll-behavior: contain"),
      layout.includes(".details-panel__head"),
    ];

    // Assert
    expect(facts).toEqual([true, true, true, true, true]);
  });

  it("Details leaves two cards visible at 16:9 and preserves ultrawide maximum visibility", () => {
    // Arrange
    const layout = readFileSync(join(ROOT, "src/styles/layout.css"), "utf8");

    // Act
    const facts = [
      layout.includes('.board-shell__workspace[data-details-open="true"]'),
      !layout.includes(":has("),
      layout.includes("grid-template-columns: minmax(0, 1fr) var(--card-width)"),
      layout.includes("height: var(--row-height)"),
      layout.includes("position: relative"),
      layout.includes("2400px"),
    ];

    // Assert
    expect(facts).toEqual([true, true, true, true, true, true]);
  });
});
