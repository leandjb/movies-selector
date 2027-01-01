import { JSDOM } from "jsdom";
import { describe, expect, it, vi } from "vitest";
import { CardFlipController } from "../../src/scripts/card-flip-controller";

function setup(reducedMotion = false) {
  const dom = new JSDOM(`
    <div id="feed">
      <li id="card-a" data-id="a" tabindex="0"></li>
      <li id="card-b" data-id="b" tabindex="0"></li>
    </div>
    <aside id="details-panel" hidden>
      <button id="details-tab-watch">Watch</button>
      <button id="details-close">Close</button>
    </aside>
  `, { pretendToBeVisual: true });
  const { document, window } = dom.window;
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: reducedMotion,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  });
  const feed = document.getElementById("feed") as HTMLElement;
  const first = document.getElementById("card-a") as HTMLElement;
  const second = document.getElementById("card-b") as HTMLElement;
  const panel = document.getElementById("details-panel") as HTMLElement;
  const tab = document.getElementById("details-tab-watch") as HTMLElement;
  const details = {
    open: vi.fn((origin: HTMLElement) => {
      panel.hidden = false;
      tab.focus();
      return origin;
    }),
    close: vi.fn(() => {
      panel.hidden = true;
      first.focus();
    }),
  };
  const selectCard = vi.fn();
  const rectangles = new Map<HTMLElement, DOMRect>([
    [feed, { top: 100, bottom: 700, left: 0, right: 390, width: 390, height: 600 } as DOMRect],
    [first, { top: 200, bottom: 600, left: 20, right: 370, width: 350, height: 400 } as DOMRect],
    [second, { top: 760, bottom: 1160, left: 20, right: 370, width: 350, height: 400 } as DOMRect],
  ]);
  for (const [element, rectangle] of rectangles) {
    element.getBoundingClientRect = vi.fn(() => rectangle);
  }
  const controller = new CardFlipController({
    window: window as unknown as Window,
    document,
    feed,
    panel,
    details,
    selectCard,
  });
  return { dom, document, window, feed, first, second, panel, tab, details, selectCard, rectangles, controller };
}

describe("CardFlipController", () => {
  it("flips a centered card and only centers a peeking card", () => {
    // Arrange
    const { first, second, details, selectCard, controller } = setup();

    // Act
    controller.activate(second);
    const peekingOpen = controller.isOpen;
    controller.activate(first);

    // Assert
    expect(peekingOpen).toBe(false);
    expect(selectCard).toHaveBeenCalledWith("b");
    expect(controller.isOpen).toBe(true);
    expect(controller.activeCard).toBe(first);
    expect(details.open).toHaveBeenCalledWith(first);
  });

  it("Close, Back, Escape, and scrolling away flip to the focused front", () => {
    // Arrange
    const closeCase = setup();
    closeCase.controller.activate(closeCase.first);

    // Act
    closeCase.document.getElementById("details-close")!.dispatchEvent(
      new closeCase.window.MouseEvent("click", { bubbles: true }),
    );
    const closedByButton = [
      closeCase.controller.isOpen,
      closeCase.first.inert,
      closeCase.document.activeElement === closeCase.first,
    ];

    for (const key of ["Back", "Escape"]) {
      closeCase.controller.activate(closeCase.first);
      closeCase.tab.dispatchEvent(new closeCase.window.KeyboardEvent("keydown", {
        key,
        bubbles: true,
      }));
    }
    const closedByKeys = [closeCase.controller.isOpen, closeCase.document.activeElement === closeCase.first];

    closeCase.controller.activate(closeCase.first);
    closeCase.first.getBoundingClientRect = () => ({
      top: -500,
      bottom: -100,
      left: 20,
      right: 370,
      width: 350,
      height: 400,
    } as DOMRect);
    closeCase.feed.dispatchEvent(new closeCase.window.Event("scroll"));
    const closedByScroll = [
      closeCase.controller.isOpen,
      closeCase.first.inert,
      closeCase.document.activeElement === closeCase.first,
    ];

    // Assert
    expect(closedByButton).toEqual([false, false, true]);
    expect(closedByKeys).toEqual([false, true]);
    expect(closedByScroll).toEqual([false, false, true]);
    expect(closeCase.details.close).toHaveBeenCalledTimes(4);
  });

  it("moves focus to the active Details tab, makes the front inert, and restores it", () => {
    // Arrange
    const { controller, first, panel, tab, document } = setup();
    first.focus();

    // Act
    controller.activate(first);
    const openState = [panel.hidden, first.inert, document.activeElement === tab];
    controller.flipBack();

    // Assert
    expect(openState).toEqual([false, true, true]);
    expect(panel.hidden).toBe(true);
    expect(first.inert).toBe(false);
    expect(document.activeElement).toBe(first);
  });

  it("uses a cross-fade mode without rotation when reduced motion is requested", () => {
    // Arrange
    const reduced = setup(true);
    const normal = setup(false);

    // Act
    reduced.controller.activate(reduced.first);
    normal.controller.activate(normal.first);

    // Assert
    expect(reduced.panel.dataset.flipMotion).toBe("crossfade");
    expect(normal.panel.dataset.flipMotion).toBe("flip");
    expect(reduced.first.dataset.flipMotion).toBe("crossfade");
    expect(normal.first.dataset.flipMotion).toBe("flip");
  });
});
