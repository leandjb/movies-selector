import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import {
  calculateVisibleCount,
  clampCarouselIndex,
  CarouselController,
} from "../../src/scripts/carousel";
import {
  moveInFocusZone,
  SpatialFocusController,
  type SpatialZone,
} from "../../src/scripts/spatial-focus";

describe("carousel model", () => {
  it("keeps stable selection and clamps movement at both boundaries: Select the next movie; Reach the carousel boundary", () => {
    // Arrange
    const dom = new JSDOM("<ol id=\"cards\"><li></li><li></li><li></li></ol>");
    const controller = new CarouselController({
      window: dom.window as unknown as Window,
      document: dom.window.document,
      root: dom.window.document.getElementById("cards") as HTMLElement,
      ids: ["a", "b", "c"],
    });

    // Act
    controller.select("b");
    const middle = controller.selectedId;
    controller.select("missing");
    controller.next();
    const nextId = controller.selectedId;
    controller.next();
    const boundaryId = controller.selectedId;
    controller.previous();
    controller.previous();
    const leftId = controller.selectedId;
    controller.previous();
    const finalId = controller.selectedId;

    // Assert
    expect([middle, nextId, boundaryId, leftId, finalId]).toEqual(["b", "c", "c", "a", "a"]);
  });

  it("calculates three by default, five on ultrawide, and at least two from allocated Details widths", () => {
    // Arrange
    const widths = [720, 960, 1600, 2400];
    const tvWidths = [1920, 2880, 3840];

    // Act
    const normal = widths.map((width) => calculateVisibleCount({ width, gap: 16, minimumCardWidth: 280 }));
    const details = widths.map((width) => calculateVisibleCount({ width, gap: 16, minimumCardWidth: 280, detailsOpen: true }));
    const tvDetails = tvWidths.map((width) => calculateVisibleCount({ width, gap: 16, minimumCardWidth: 280, detailsOpen: true }));

    // Assert
    expect(normal).toEqual([2, 3, 5, 5]);
    expect(details).toEqual([2, 3, 5, 5]);
    expect(tvDetails).toEqual([5, 5, 5]);
  });

  it("Carousel stays still: clamps indices without reordering or wrapping", () => {
    // Arrange
    const indexes = [-4, 0, 2, 8];

    // Act
    const clamped = indexes.map((index) => clampCarouselIndex(index, 3));

    // Assert
    expect(clamped).toEqual([0, 0, 2, 2]);
  });
});

describe("spatial focus", () => {
  it("Bottom rail follows visual order: moves deterministically across zones and within horizontal rows; Move from carousel to actions; Move from actions to status", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="status"></button>
      <ol id="carousel"><li><button id="card-a"></button></li><li><button id="card-b"></button></li></ol>
      <button id="details"></button>
      <button id="rail-left"></button><button id="rail-center"></button><button id="rail-right"></button>
    `);
    const zones: SpatialZone[] = [
      { name: "status", items: [dom.window.document.getElementById("status") as HTMLElement] },
      { name: "carousel", items: [
        dom.window.document.getElementById("card-a") as HTMLElement,
        dom.window.document.getElementById("card-b") as HTMLElement,
      ] },
      { name: "details", items: [dom.window.document.getElementById("details") as HTMLElement] },
      { name: "rail", items: [
        dom.window.document.getElementById("rail-left") as HTMLElement,
        dom.window.document.getElementById("rail-center") as HTMLElement,
        dom.window.document.getElementById("rail-right") as HTMLElement,
      ] },
    ];
    const controller = new SpatialFocusController({
      window: dom.window as unknown as Window,
      document: dom.window.document,
      zones,
    });

    // Act
    controller.focus("carousel", 0);
    moveInFocusZone(controller, "ArrowRight");
    const rightId = dom.window.document.activeElement?.id;
    moveInFocusZone(controller, "ArrowDown");
    const detailsId = dom.window.document.activeElement?.id;
    moveInFocusZone(controller, "ArrowDown");
    const railId = dom.window.document.activeElement?.id;
    moveInFocusZone(controller, "ArrowLeft");
    const railLeftId = dom.window.document.activeElement?.id;
    moveInFocusZone(controller, "ArrowUp");
    const detailsAgainId = dom.window.document.activeElement?.id;
    moveInFocusZone(controller, "ArrowUp");
    const carouselId = dom.window.document.activeElement?.id;

    // Assert
    expect([rightId, detailsId, railId, railLeftId, detailsAgainId, carouselId]).toEqual([
      "card-b",
      "details",
      "rail-left",
      "rail-left",
      "details",
      "card-a",
    ]);
  });

  it("Search input is editing: suppresses directional navigation while text editing", () => {
    // Arrange
    const dom = new JSDOM(`<input id="search"><button id="card"></button>`);
    const input = dom.window.document.getElementById("search") as HTMLInputElement;
    input.focus();
    const controller = new SpatialFocusController({
      window: dom.window as unknown as Window,
      document: dom.window.document,
      zones: [{ name: "carousel", items: [dom.window.document.getElementById("card") as HTMLElement] }],
    });

    // Act
    const handled = controller.handleKey(new dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));

    // Assert
    expect(handled).toBe(false);
  });
});
