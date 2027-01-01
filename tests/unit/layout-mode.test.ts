import { JSDOM } from "jsdom";
import { describe, expect, it, vi } from "vitest";
import {
  LayoutModeController,
  resolveLayoutMode,
  type LayoutMode,
} from "../../src/scripts/layout-mode-controller";

describe("LayoutModeController", () => {
  it("maps orientation and dimensions to feed, upright-notice, and board modes", () => {
    // Arrange
    const matrix: Array<[number, number, LayoutMode]> = [
      [390, 844, "feed"],
      [820, 1180, "feed"],
      [1080, 1920, "feed"],
      [844, 390, "upright-notice"],
      [932, 430, "upright-notice"],
      [1280, 720, "board"],
      [1920, 1080, "board"],
    ];

    // Act
    const modes = matrix.map(([width, height]) => resolveLayoutMode(width, height));

    // Assert
    expect(modes).toEqual(matrix.map(([, , mode]) => mode));
  });

  it("preserves an open card back while the upright notice is active", () => {
    // Arrange
    const dom = new JSDOM(`
      <main id="board-shell"></main>
      <section id="rotate-landscape" hidden></section>
    `);
    const window = dom.window as unknown as Window;
    let width = 390;
    let height = 844;
    let cardBackOpen = true;
    Object.defineProperties(window, {
      innerWidth: { configurable: true, get: () => width },
      innerHeight: { configurable: true, get: () => height },
      matchMedia: {
        configurable: true,
        value: () => ({
          get matches() {
            return height > width;
          },
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }),
      },
    });
    const restoreCardBack = vi.fn((open: boolean) => {
      cardBackOpen = open;
    });
    const shell = dom.window.document.getElementById("board-shell") as HTMLElement;
    const notice = dom.window.document.getElementById("rotate-landscape") as HTMLElement;
    const controller = new LayoutModeController({
      window,
      shell,
      notice,
      getCardBackOpen: () => cardBackOpen,
      setCardBackOpen: restoreCardBack,
    });

    // Act
    const initialMode = controller.mode;
    width = 844;
    height = 390;
    window.dispatchEvent(new dom.window.Event("resize"));
    const noticeMode = controller.mode;
    const backWhileNotice = cardBackOpen;
    width = 390;
    height = 844;
    window.dispatchEvent(new dom.window.Event("resize"));
    const restoredMode = controller.mode;

    // Assert
    expect([initialMode, noticeMode, restoredMode]).toEqual([
      "feed",
      "upright-notice",
      "feed",
    ]);
    expect(backWhileNotice).toBe(false);
    expect(cardBackOpen).toBe(true);
    expect(restoreCardBack).toHaveBeenCalledTimes(2);
    expect(shell.dataset.layout).toBe("feed");
    expect(shell.hidden).toBe(false);
    expect(notice.hidden).toBe(true);
  });
});
