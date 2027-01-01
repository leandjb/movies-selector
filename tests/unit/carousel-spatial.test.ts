import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import {
  calculateCarouselGeometry,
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
  it("derives card, shell, and panel slots from the design D1 matrix", () => {
    // Arrange
    const matrix = [
      { viewport: { width: 1366, height: 768 }, headerHeight: 80, railHeight: 92, gap: 16, padding: 12, cardChrome: 120, detailsOpen: false, expectedCount: 3, expectedCardWidth: 319 },
      { viewport: { width: 1920, height: 1080 }, headerHeight: 80, railHeight: 92, gap: 16, padding: 12, cardChrome: 120, detailsOpen: false, expectedCount: 3, expectedCardWidth: 498 },
      { viewport: { width: 1440, height: 900 }, headerHeight: 80, railHeight: 92, gap: 16, padding: 12, cardChrome: 120, detailsOpen: false, expectedCount: 3, expectedCardWidth: 378 },
      { viewport: { width: 2560, height: 1080 }, headerHeight: 80, railHeight: 92, gap: 16, padding: 12, cardChrome: 120, detailsOpen: false, expectedCount: 4, expectedCardWidth: 498 },
    ];

    // Act
    const layouts = matrix.map((row) => calculateCarouselGeometry(row));

    // Assert
    expect(layouts.map(({ visibleCount }) => visibleCount)).toEqual(
      matrix.map(({ expectedCount }) => expectedCount),
    );
    layouts.forEach(({ cardWidth }, index) => {
      expect(Math.abs(cardWidth - matrix[index]!.expectedCardWidth)).toBeLessThanOrEqual(30);
    });
  });

  it("caps cards at 780px and the shell at 2400px", () => {
    // Arrange
    const options = {
      viewport: { width: 3840, height: 2160 },
      headerHeight: 80,
      railHeight: 92,
      gap: 16,
      padding: 12,
      cardChrome: 120,
      detailsOpen: false,
    };

    // Act
    const layout = calculateCarouselGeometry(options);

    // Assert
    expect(layout.cardWidth).toBeLessThanOrEqual(780);
    expect(layout.shellWidth).toBeLessThanOrEqual(2400);
  });

  it("clamps visible counts from three through five", () => {
    // Arrange
    const narrow = { viewport: { width: 1280, height: 720 }, headerHeight: 80, railHeight: 92, gap: 16, padding: 12, cardChrome: 120 };
    const wide = { viewport: { width: 3840, height: 2160 }, headerHeight: 80, railHeight: 92, gap: 16, padding: 12, cardChrome: 120 };

    // Act
    const narrowLayout = calculateCarouselGeometry(narrow);
    const wideLayout = calculateCarouselGeometry(wide);

    // Assert
    expect(narrowLayout.visibleCount).toBeGreaterThanOrEqual(3);
    expect(narrowLayout.visibleCount).toBeLessThanOrEqual(5);
    expect(wideLayout.visibleCount).toBeGreaterThanOrEqual(3);
    expect(wideLayout.visibleCount).toBeLessThanOrEqual(5);
  });

  it("removes exactly one slot with Details open and preserves card width", () => {
    // Arrange
    const options = {
      viewport: { width: 1920, height: 1080 },
      headerHeight: 80,
      railHeight: 92,
      gap: 16,
      padding: 12,
      cardChrome: 120,
    };

    // Act
    const closed = calculateCarouselGeometry({ ...options, detailsOpen: false });
    const open = calculateCarouselGeometry({ ...options, detailsOpen: true });

    // Assert
    expect(open.visibleCount).toBe(closed.visibleCount - 1);
    expect(open.cardWidth).toBe(closed.cardWidth);
    expect(open.panelWidth).toBe(closed.cardWidth);
  });

  it("keeps the full 2:3 poster ratio for landscape board sizing", () => {
    // Arrange
    const options = {
      viewport: { width: 844, height: 390 },
      headerHeight: 64,
      railHeight: 82,
      gap: 16,
      padding: 12,
      gutter: 16,
      cardChrome: 120,
    };

    // Act
    const geometry = calculateCarouselGeometry(options);

    // Assert
    expect(geometry.rowHeight).toBeGreaterThan(geometry.cardWidth);
    expect((geometry.rowHeight - 120) / geometry.cardWidth).toBeCloseTo(1.5, 1);
  });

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
