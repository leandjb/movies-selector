import { JSDOM } from "jsdom";
import { describe, expect, it, vi } from "vitest";
import { FocusRecoveryController } from "../../src/scripts/focus-recovery";

function setup(): {
  dom: JSDOM;
  controller: FocusRecoveryController;
  clear: HTMLElement;
  winner: HTMLElement;
  add: HTMLElement;
  details: HTMLElement;
} {
  // Arrange
  const dom = new JSDOM(`
    <button id="add-movies"></button>
    <div id="movie-grid">
      <button id="selected-card" class="menu__card--selected"></button>
    </div>
    <aside id="details-panel">
      <button id="details-tab-watch" aria-selected="true"></button>
      <button id="details-tab-about" aria-selected="false"></button>
    </aside>
    <div id="add-modal">
      <button class="modal__x">Close</button>
      <section id="add-method-list">
        <button id="add-first">Search</button>
        <button id="add-second">Advanced</button>
      </section>
      <section id="add-screen-search" hidden>
        <input id="search-input">
      </section>
    </div>
    <div id="winner-modal">
      <button id="winner-close" class="modal__x">Close</button>
    </div>
    <div id="clear-modal">
      <button id="clear-close" class="modal__x">Close</button>
      <button id="clear-cancel" class="modal__cancel">Cancel</button>
      <button id="clear-confirm">Erase</button>
    </div>
  `);
  const controller = new FocusRecoveryController({
    document: dom.window.document,
  });
  return {
    dom,
    controller,
    clear: dom.window.document.getElementById("clear-modal") as HTMLElement,
    winner: dom.window.document.getElementById("winner-modal") as HTMLElement,
    add: dom.window.document.getElementById("add-modal") as HTMLElement,
    details: dom.window.document.getElementById("details-panel") as HTMLElement,
  };
}

function loseFocus(dom: JSDOM): void {
  (dom.window.document.activeElement as HTMLElement | null)?.blur();
}

describe("FocusRecoveryController", () => {
  it("recovers through Erase, Winner, Add, Details, selected-card, and Add-movies priorities", () => {
    // Arrange
    const { dom, clear, winner, add, details } = setup();
    const focused: Array<string | undefined> = [];

    // Act
    loseFocus(dom);
    dom.window.document.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }));
    focused.push(dom.window.document.activeElement?.id);
    clear.hidden = true;
    loseFocus(dom);
    dom.window.document.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }));
    focused.push(dom.window.document.activeElement?.id);
    winner.hidden = true;
    loseFocus(dom);
    dom.window.document.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }));
    focused.push(dom.window.document.activeElement?.id);
    (dom.window.document.getElementById("add-first") as HTMLElement).hidden = true;
    (dom.window.document.getElementById("add-second") as HTMLElement).focus();
    loseFocus(dom);
    dom.window.document.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }));
    focused.push(dom.window.document.activeElement?.id);
    add.hidden = true;
    loseFocus(dom);
    dom.window.document.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }));
    focused.push(dom.window.document.activeElement?.id);
    details.hidden = true;
    loseFocus(dom);
    dom.window.document.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    }));
    focused.push(dom.window.document.activeElement?.id);
    (dom.window.document.getElementById("selected-card") as HTMLElement).remove();
    loseFocus(dom);
    dom.window.document.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    }));
    focused.push(dom.window.document.activeElement?.id);

    // Assert
    expect(focused).toEqual([
      "clear-cancel",
      "winner-close",
      "add-first",
      "add-second",
      "details-tab-watch",
      "selected-card",
      "add-movies",
    ]);
  });

  it("prevents the recovery key without activating any recovered action", () => {
    // Arrange
    const { dom, clear } = setup();
    clear.querySelectorAll<HTMLElement>("button").forEach((button) => {
      button.addEventListener("click", () => vi.fn()());
    });
    const click = vi.fn();
    const cancel = dom.window.document.getElementById("clear-cancel") as HTMLElement;
    cancel.addEventListener("click", click);

    // Act
    loseFocus(dom);
    const event = new dom.window.KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    dom.window.document.dispatchEvent(event);

    // Assert
    expect(event.defaultPrevented).toBe(true);
    expect(dom.window.document.activeElement).toBe(cancel);
    expect(click).not.toHaveBeenCalled();
  });

  it("is inactive while an element already holds focus", () => {
    // Arrange
    const { dom } = setup();
    const existing = dom.window.document.getElementById("add-movies") as HTMLElement;
    existing.focus();

    // Act
    const event = new dom.window.KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    dom.window.document.dispatchEvent(event);

    // Assert
    expect(event.defaultPrevented).toBe(false);
    expect(dom.window.document.activeElement).toBe(existing);
  });
});
