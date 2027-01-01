import { JSDOM } from "jsdom";
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DetailsPanelController } from "../../src/scripts/details-panel-controller";
import { CountrySelectorController } from "../../src/scripts/country-selector-controller";

describe("DetailsPanelController", () => {
  it("Close is reachable from tabs and returns focus to the active tab or origin card", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="origin"></button>
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <button id="details-close"></button>
        <section id="details-watch-panel"></section>
        <section id="details-about-panel" hidden></section>
      </aside>
    `);
    const doc = dom.window.document;
    const origin = doc.getElementById("origin") as HTMLElement;
    const panel = doc.getElementById("details-panel") as HTMLElement;
    const close = doc.getElementById("details-close") as HTMLElement;
    const watch = doc.getElementById("details-tab-watch") as HTMLElement;
    const about = doc.getElementById("details-tab-about") as HTMLElement;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel,
    });

    // Act
    controller.open(origin);
    watch.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    const watchLeft = doc.activeElement?.id;
    watch.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    const watchUp = doc.activeElement?.id;
    close.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const downReturn = doc.activeElement?.id;
    controller.setTab("about");
    about.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    const aboutRight = doc.activeElement?.id;
    close.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    const leftReturn = doc.activeElement?.id;
    about.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    const aboutUp = doc.activeElement?.id;
    close.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const enterClosed = panel.hidden;
    const enterReturn = doc.activeElement?.id;
    controller.open(origin);
    doc.getElementById("details-close")!.focus();
    close.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Back", bubbles: true }));
    const backClosed = panel.hidden;
    const backReturn = doc.activeElement?.id;

    // Assert
    expect([
      watchLeft,
      watchUp,
      downReturn,
      aboutRight,
      leftReturn,
      aboutUp,
    ]).toEqual([
      "details-tab-watch",
      "details-close",
      "details-tab-watch",
      "details-close",
      "details-tab-about",
      "details-close",
    ]);
    expect([enterClosed, enterReturn, backClosed, backReturn]).toEqual([
      true,
      "origin",
      true,
      "origin",
    ]);
  });

  it("Only Watch and About are valid tab targets", () => {
    // Arrange
    const dom = new JSDOM(`
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <section id="details-watch-panel" tabindex="0"></section>
        <section id="details-about-panel" tabindex="0" hidden></section>
      </aside>
    `);
    const doc = dom.window.document;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel: doc.getElementById("details-panel") as HTMLElement,
    });

    // Act
    controller.open();
    controller.setTab("links" as never);
    const watchTab = doc.getElementById("details-tab-watch") as HTMLElement;
    watchTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    const activeAfterRight = controller.activeTab;

    // Assert
    expect(activeAfterRight).toBe("about");
    expect(doc.querySelector("#details-tab-links")).toBeNull();
  });

  it("Details opens for selected card: opens in place and focuses the Watch tab", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="origin"></button>
      <aside id="details-panel" hidden>
        <button id="details-tab-watch"></button>
        <button id="details-tab-about"></button>
        <section id="details-watch-panel"></section>
        <section id="details-about-panel" hidden></section>
      </aside>
    `);
    const panel = dom.window.document.getElementById("details-panel") as HTMLElement;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: dom.window.document,
      panel,
    });
    const origin = dom.window.document.getElementById("origin") as HTMLElement;

    // Act
    controller.open(origin);
    const openState = [panel.hidden, controller.activeTab];
    const activeId = dom.window.document.activeElement?.id;

    // Assert
    expect(openState).toEqual([false, "watch"]);
    expect(activeId).toBe("details-tab-watch");
  });

  it("Panel tabs change content: switches views without closing or changing selection", () => {
    // Arrange
    const dom = new JSDOM(`
      <aside id="details-panel" hidden>
        <button id="details-tab-watch"></button>
        <button id="details-tab-about"></button>
        <section id="details-watch-panel"></section>
        <section id="details-about-panel" hidden></section>
      </aside>
    `);
    const doc = dom.window.document;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel: doc.getElementById("details-panel") as HTMLElement,
    });

    // Act
    controller.open();
    controller.setTab("about");

    // Assert
    expect(controller.activeTab).toBe("about");
    expect((doc.getElementById("details-watch-panel") as HTMLElement).hidden).toBe(true);
    expect((doc.getElementById("details-about-panel") as HTMLElement).hidden).toBe(false);
  });

  it("Panel closes with Back: closes and returns focus to the origin", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="origin"></button>
      <aside id="details-panel" hidden>
        <button id="details-tab-watch"></button>
        <button id="details-tab-about"></button>
        <section id="details-watch-panel"></section>
        <section id="details-about-panel" hidden></section>
      </aside>
    `);
    const doc = dom.window.document;
    const origin = doc.getElementById("origin") as HTMLElement;
    origin.focus();
    const panel = doc.getElementById("details-panel") as HTMLElement;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel,
    });

    // Act
    controller.open(origin);
    controller.close();

    // Assert
    expect(panel.hidden).toBe(true);
    expect(doc.activeElement).toBe(origin);
  });

  it("tab arrows and Down navigation use a stable D-pad-equivalent focus path", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="origin"></button>
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <section id="details-watch-panel" tabindex="0"></section>
        <section id="details-about-panel" tabindex="0" hidden></section>
      </aside>
    `);
    const doc = dom.window.document;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel: doc.getElementById("details-panel") as HTMLElement,
    });

    // Act
    controller.open(doc.getElementById("origin") as HTMLElement);
    controller.setTab("watch");
    const watchTab = doc.getElementById("details-tab-watch") as HTMLElement;
    watchTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    const activeAfterArrow = controller.activeTab;
    const aboutTab = doc.getElementById(`details-tab-${activeAfterArrow}`) as HTMLElement;
    aboutTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const focusAfterDown = doc.activeElement?.id;

    // Assert
    expect(activeAfterArrow).toBe("about");
    expect(focusAfterDown).toBe("details-about-panel");
  });

  it("Tab and body focus levels provide one-level exits and preserve the panel", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="origin"></button>
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <section id="details-watch-panel" tabindex="0"></section>
        <section id="details-about-panel" tabindex="0" hidden></section>
      </aside>
    `);
    const doc = dom.window.document;
    const origin = doc.getElementById("origin") as HTMLElement;
    const panel = doc.getElementById("details-panel") as HTMLElement;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel,
    });

    // Act
    controller.open(origin);
    const watchTab = doc.getElementById("details-tab-watch") as HTMLElement;
    watchTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const bodyAfterDown = doc.activeElement?.id;
    const levelAfterDown = controller.navigationLevel;
    const watchBody = doc.getElementById("details-watch-panel") as HTMLElement;
    watchBody.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    const tabAfterLeft = doc.activeElement?.id;
    const levelAfterLeft = controller.navigationLevel;
    watchTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    watchBody.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    const tabAfterUp = doc.activeElement?.id;
    watchTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    watchBody.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Back", bubbles: true }));
    const tabAfterBack = doc.activeElement?.id;
    const levelAfterBack = controller.navigationLevel;
    const openAfterBack = panel.hidden;

    // Assert
    expect(bodyAfterDown).toBe("details-watch-panel");
    expect(levelAfterDown).toBe("body");
    expect(tabAfterLeft).toBe("details-tab-watch");
    expect(levelAfterLeft).toBe("tab");
    expect(tabAfterUp).toBe("details-tab-watch");
    expect(tabAfterBack).toBe("details-tab-watch");
    expect(levelAfterBack).toBe("tab");
    expect(openAfterBack).toBe(false);
  });

  it("Second Back and Escape close only from the active tab", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="origin"></button>
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <section id="details-watch-panel" tabindex="0"></section>
        <section id="details-about-panel" tabindex="0" hidden></section>
      </aside>
    `);
    const doc = dom.window.document;
    const origin = doc.getElementById("origin") as HTMLElement;
    const panel = doc.getElementById("details-panel") as HTMLElement;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel,
    });

    // Act
    controller.open(origin);
    const watchTab = doc.getElementById("details-tab-watch") as HTMLElement;
    watchTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const watchBody = doc.getElementById("details-watch-panel") as HTMLElement;
    watchBody.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    const tabAfterEscape = doc.activeElement?.id;
    watchTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    const hiddenAfterEscape = panel.hidden;
    const focusAfterEscape = doc.activeElement?.id;

    // Assert
    expect(tabAfterEscape).toBe("details-tab-watch");
    expect(hiddenAfterEscape).toBe(true);
    expect(focusAfterEscape).toBe("origin");
  });

  it("Watch and About controls are traversed from visible enabled controls", () => {
    // Arrange
    const dom = new JSDOM(`
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <section id="details-watch-panel" tabindex="0">
          <button id="country-control"></button>
          <button id="watch-retry" hidden></button>
          <a id="stream-provider" href="https://example.com/stream">Stream</a>
          <a id="rent-provider" href="https://example.com/rent" aria-disabled="true">Rent</a>
        </section>
        <section id="details-about-panel" tabindex="0" hidden></section>
        <a id="details-panel-source" href="https://example.com/tmdb">TMDB</a>
      </aside>
    `);
    const doc = dom.window.document;
    const panel = doc.getElementById("details-panel") as HTMLElement;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel,
    });
    for (const element of doc.querySelectorAll<HTMLElement>("a, button")) {
      element.scrollIntoView = vi.fn();
    }

    // Act
    controller.open();
    const watchTab = doc.getElementById("details-tab-watch") as HTMLElement;
    watchTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const watchBody = doc.getElementById("details-watch-panel") as HTMLElement;
    watchBody.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const watchControlAfterDown = doc.activeElement?.id;
    doc.activeElement?.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const streamingAfterDown = doc.activeElement?.id;
    doc.activeElement?.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const rentAfterDown = doc.activeElement?.id;
    controller.setTab("about");
    const aboutTab = doc.getElementById("details-tab-about") as HTMLElement;
    aboutTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const aboutBody = doc.getElementById("details-about-panel") as HTMLElement;
    aboutBody.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const aboutAfterDown = doc.activeElement?.id;

    // Assert
    expect(watchControlAfterDown).toBe("country-control");
    expect(streamingAfterDown).toBe("stream-provider");
    expect(rentAfterDown).toBe("details-panel-source");
    expect(aboutAfterDown).toBe("details-panel-source");
  });

  it("Consumed internal Back does not reach the document-level close listener", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="origin"></button>
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <section id="details-watch-panel" tabindex="0"></section>
      </aside>
    `);
    const doc = dom.window.document;
    const panel = doc.getElementById("details-panel") as HTMLElement;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel,
    });
    const documentClose = vi.fn();
    doc.addEventListener("keydown", documentClose);

    // Act
    controller.open(doc.getElementById("origin") as HTMLElement);
    const watchTab = doc.getElementById("details-tab-watch") as HTMLElement;
    watchTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const watchBody = doc.getElementById("details-watch-panel") as HTMLElement;
    watchBody.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Back", bubbles: true }));
    const panelOpen = !panel.hidden;

    // Assert
    expect(panelOpen).toBe(true);
    expect(documentClose).not.toHaveBeenCalled();
  });

  it("moves from the last body control to Source without changing the active tab", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="origin"></button>
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <section id="details-watch-panel" tabindex="0">
          <button id="first-control"></button>
          <a id="last-control" href="https://example.com/last">Last control</a>
        </section>
        <section id="details-about-panel" tabindex="0" hidden></section>
        <a id="details-panel-source" href="https://example.com/source">Source</a>
      </aside>
    `);
    const doc = dom.window.document;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel: doc.getElementById("details-panel") as HTMLElement,
    });
    const origin = doc.getElementById("origin") as HTMLElement;
    for (const element of doc.querySelectorAll<HTMLElement>("a, button")) {
      element.scrollIntoView = vi.fn();
    }

    // Act
    controller.open(origin);
    const watchTab = doc.getElementById("details-tab-watch") as HTMLElement;
    watchTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const watchBody = doc.getElementById("details-watch-panel") as HTMLElement;
    watchBody.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    doc.activeElement?.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const lastControl = doc.activeElement as HTMLElement;
    lastControl.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const sourceAfterDown = doc.activeElement?.id;

    // Assert
    expect(sourceAfterDown).toBe("details-panel-source");
    expect(controller.activeTab).toBe("watch");
    expect(controller.isOpen).toBe(true);
  });

  it("moves from a static lower scroll boundary to Source and preserves the active tab", () => {
    // Arrange
    const dom = new JSDOM(`
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <section id="details-watch-panel" tabindex="0"></section>
        <section id="details-about-panel" tabindex="0" hidden></section>
        <a id="details-panel-source" href="https://example.com/source">Source</a>
      </aside>
    `);
    const doc = dom.window.document;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel: doc.getElementById("details-panel") as HTMLElement,
    });
    const aboutBody = doc.getElementById("details-about-panel") as HTMLElement;
    Object.defineProperties(aboutBody, {
      clientHeight: { configurable: true, value: 40 },
      scrollHeight: { configurable: true, value: 100 },
    });

    // Act
    controller.open();
    controller.setTab("about");
    const aboutTab = doc.getElementById("details-tab-about") as HTMLElement;
    aboutTab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    aboutBody.scrollTop = 60;
    aboutBody.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const focusedAfterBoundary = doc.activeElement?.id;

    // Assert
    expect(focusedAfterBoundary).toBe("details-panel-source");
    expect(controller.activeTab).toBe("about");
    expect(controller.isOpen).toBe(true);
  });

  it("falls back to the active tab when Source is unavailable", () => {
    // Arrange
    const dom = new JSDOM(`
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <section id="details-watch-panel" tabindex="0">
          <button id="only-control"></button>
        </section>
        <section id="details-about-panel" tabindex="0" hidden></section>
        <a id="details-panel-source" hidden href="https://example.com/source">Source</a>
      </aside>
    `);
    const doc = dom.window.document;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel: doc.getElementById("details-panel") as HTMLElement,
    });

    // Act
    controller.open();
    const tab = doc.getElementById("details-tab-watch") as HTMLElement;
    tab.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const body = doc.getElementById("details-watch-panel") as HTMLElement;
    body.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    doc.activeElement?.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
    }));

    // Assert
    expect(doc.activeElement?.id).toBe("details-tab-watch");
    expect(controller.activeTab).toBe("watch");
    expect(controller.isOpen).toBe(true);
  });

  it("Source Up returns to the last visible control or the active tab", () => {
    // Arrange
    const dom = new JSDOM(`
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <section id="details-watch-panel" tabindex="0">
          <button id="first-control"></button>
          <button id="last-control"></button>
        </section>
        <section id="details-about-panel" tabindex="0" hidden></section>
        <a id="details-panel-source" href="https://example.com/source">Source</a>
      </aside>
    `);
    const doc = dom.window.document;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel: doc.getElementById("details-panel") as HTMLElement,
    });
    const source = doc.getElementById("details-panel-source") as HTMLElement;
    for (const control of doc.querySelectorAll<HTMLElement>("button")) {
      control.scrollIntoView = vi.fn();
    }

    // Act
    controller.open();
    source.focus();
    source.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    const watchReturn = doc.activeElement?.id;
    const watchLevel = controller.navigationLevel;
    controller.setTab("about");
    source.focus();
    source.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    const aboutReturn = doc.activeElement?.id;
    const aboutLevel = controller.navigationLevel;

    // Assert
    expect(watchReturn).toBe("last-control");
    expect(watchLevel).toBe("control");
    expect(aboutReturn).toBe("details-tab-about");
    expect(aboutLevel).toBe("tab");
  });
});

describe("Details page reading", () => {
  function setup(tab: "watch" | "about") {
    // Arrange
    const dom = new JSDOM(`
      <aside id="details-panel" hidden>
        <button id="details-tab-watch" tabindex="0"></button>
        <button id="details-tab-about" tabindex="-1"></button>
        <section id="details-watch-panel" tabindex="0">
          <button id="watch-first">First Watch control</button>
          <a id="watch-last" href="https://example.com/watch">Last Watch control</a>
        </section>
        <section id="details-about-panel" tabindex="0" hidden>
          <button id="about-first">First About control</button>
          <a id="about-last" href="https://example.com/about">Last About control</a>
        </section>
        <a id="details-panel-source" href="https://example.com/source">Source</a>
      </aside>
    `);
    const doc = dom.window.document;
    const panel = doc.getElementById("details-panel") as HTMLElement;
    const controller = new DetailsPanelController({
      window: dom.window as unknown as Window,
      document: doc,
      panel,
    });
    const body = doc.getElementById(`details-${tab}-panel`) as HTMLElement;
    const first = doc.getElementById(`${tab}-first`) as HTMLElement;
    const last = doc.getElementById(`${tab}-last`) as HTMLElement;
    const source = doc.getElementById("details-panel-source") as HTMLElement;
    const bodyRect = rectangle(0, 100);
    Object.defineProperties(body, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 400 },
    });
    body.getBoundingClientRect = () => bodyRect;
    const scrollBy = vi.fn(({ top }: ScrollToOptions) => {
      body.scrollTop = Math.max(0, Math.min(300, body.scrollTop + Number(top ?? 0)));
    });
    body.scrollBy = scrollBy as unknown as typeof body.scrollBy;
    first.scrollIntoView = vi.fn();
    last.scrollIntoView = vi.fn();
    source.scrollIntoView = vi.fn();
    controller.open();
    controller.setTab(tab);
    return { dom, doc, controller, body, first, last, source, scrollBy };
  }

  function rectangle(top: number, bottom: number): DOMRect {
    return {
      x: 0,
      y: top,
      top,
      right: 240,
      bottom,
      left: 0,
      width: 240,
      height: bottom - top,
      toJSON: () => ({}),
    };
  }

  for (const tab of ["watch", "about"] as const) {
    it(`${tab} focuses a fully visible next control`, () => {
      // Arrange
      const { dom, doc, body, first, last } = setup(tab);
      body.getBoundingClientRect = () => rectangle(0, 100);
      first.getBoundingClientRect = () => rectangle(10, 30);
      last.getBoundingClientRect = () => rectangle(40, 60);
      first.focus();

      // Act
      first.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
      }));

      // Assert
      expect(doc.activeElement).toBe(last);
    });

    it(`${tab} pages before an off-screen next control`, () => {
      // Arrange
      const { dom, doc, body, first, last, scrollBy } = setup(tab);
      body.getBoundingClientRect = () => rectangle(0, 100);
      first.getBoundingClientRect = () => rectangle(10, 30);
      last.getBoundingClientRect = () => rectangle(180, 200);
      first.focus();

      // Act
      first.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
      }));

      // Assert
      expect(scrollBy).toHaveBeenCalledWith({ top: 75, behavior: "auto" });
      expect(doc.activeElement).toBe(first);
    });

    it(`${tab} reaches the source action at the bottom boundary`, () => {
      // Arrange
      const { dom, doc, body, first, last, source } = setup(tab);
      body.scrollTop = 300;
      first.getBoundingClientRect = () => rectangle(-100, -80);
      last.getBoundingClientRect = () => rectangle(10, 30);
      last.focus();

      // Act
      last.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
      }));

      // Assert
      expect(doc.activeElement).toBe(source);
    });

    it(`${tab} reads upward before returning to the tab`, () => {
      // Arrange
      const { dom, doc, body, last, source, scrollBy } = setup(tab);
      body.scrollTop = 150;
      last.getBoundingClientRect = () => rectangle(-80, -60);
      source.focus();

      // Act
      source.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
        key: "ArrowUp",
        bubbles: true,
      }));
      const focusedDuringReading = doc.activeElement;
      body.scrollTop = 0;
      body.focus();
      body.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
        key: "ArrowUp",
        bubbles: true,
      }));

      // Assert
      expect(scrollBy).toHaveBeenCalledWith({ top: -75, behavior: "auto" });
      expect(focusedDuringReading).toBe(source);
      expect(doc.activeElement?.id).toBe(`details-tab-${tab}`);
    });

    it(`${tab} exits to the active tab with Left and Right`, () => {
      // Arrange
      const { dom, doc, first } = setup(tab);
      first.focus();

      // Act
      first.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
        key: "ArrowLeft",
        bubbles: true,
      }));
      const focusedAfterLeft = doc.activeElement?.id;
      first.focus();
      first.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
      }));
      const focusedAfterRight = doc.activeElement?.id;

      // Assert
      expect(focusedAfterLeft).toBe(`details-tab-${tab}`);
      expect(focusedAfterRight).toBe(`details-tab-${tab}`);
    });
  }
});

describe("CountrySelectorController", () => {
  const recordedRegions = JSON.parse(
    JSON.parse(
      readFileSync(
        join(process.cwd(), "tests/fixtures/e2e/api-themoviedb-org-3-watch-providers-regions-d3d2a898.json"),
        "utf8",
      ),
    ).body,
  ).results.map((region: { iso_3166_1: string; english_name: string }) => ({
    code: region.iso_3166_1,
    name: region.english_name,
  }));

  function setup(regions = recordedRegions, selectedCode = "CO") {
    const dom = new JSDOM(`
      <button id="country-control"></button>
      <div id="country-selector" hidden>
        <ul id="country-list" role="listbox"></ul>
      </div>
    `);
    const doc = dom.window.document;
    Object.defineProperty(dom.window.HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
    const onChange = vi.fn();
    const controller = new CountrySelectorController({
      window: dom.window as unknown as Window,
      document: doc,
      root: doc.getElementById("country-selector") as HTMLElement,
      regions,
      selectedCode,
      onChange,
    });
    return { dom, doc, controller, onChange };
  }

  it("Country list navigation: Down then Enter selects the next region", () => {
    // Arrange
    const { controller, onChange } = setup();

    // Act
    controller.open();
    controller.moveDown();
    controller.apply();

    // Assert
    expect(controller.selectedCode).toBe("CR");
    expect(onChange).toHaveBeenCalledWith("CR");
  });

  it("Country selection cancel: Escape keeps the previous region", () => {
    // Arrange
    const { dom, controller, onChange } = setup();
    controller.open();
    controller.moveDown();

    // Act
    controller.handleKey(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

    // Assert
    expect(controller.selectedCode).toBe("CO");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("Letter search reaches Argentina: typing a then r focuses it", () => {
    // Arrange
    const { dom, controller } = setup();
    controller.open();

    // Act
    controller.handleKey(new dom.window.KeyboardEvent("keydown", { key: "a", bubbles: true }));
    controller.handleKey(new dom.window.KeyboardEvent("keydown", { key: "r", bubbles: true }));

    // Assert
    expect(controller.activeIndex).toBe(recordedRegions.findIndex((region: { code: string }) =>
      region.code === "AR"));
  });

  it("Country cancel restores focus to the country control", () => {
    // Arrange
    const { dom, doc, controller } = setup();
    const control = doc.getElementById("country-control") as HTMLElement;
    controller.open();

    // Act
    controller.handleKey(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    const activeId = doc.activeElement?.id;

    // Assert
    expect(activeId).toBe(control.id);
  });

  it("First and last regions are reachable by pointer: every recorded region is rendered within the policy bound", () => {
    // Arrange
    const { doc, controller } = setup();

    // Act
    controller.open();
    const options = [...doc.querySelectorAll<HTMLElement>("#country-list [role=\"option\"]")];

    // Assert
    expect(recordedRegions).toHaveLength(139);
    expect(options).toHaveLength(139);
    expect(options.length).toBeLessThanOrEqual(250);
    expect(options.map((option) => option.dataset.code)).toEqual(
      expect.arrayContaining(["AR", "ZM", "ZW"]),
    );
  });

  it("Country list moves the active option without rebuilding its DOM", () => {
    // Arrange
    const { controller, doc } = setup();
    controller.open();
    const list = doc.getElementById("country-list") as HTMLElement;
    const options = [...list.querySelectorAll<HTMLElement>("[role=\"option\"]")];

    // Act
    controller.moveDown();
    const optionsAfterMove = [...list.querySelectorAll<HTMLElement>("[role=\"option\"]")];

    // Assert
    expect(optionsAfterMove.every((option, index) => option === options[index])).toBe(true);
  });

  it("D-pad reaches the ends of the list: Up wraps from Albania to Zimbabwe", () => {
    // Arrange
    const { doc, controller, onChange } = setup(recordedRegions, "CO");
    controller.open();

    // Act
    while ((doc.activeElement as HTMLElement | null)?.dataset.code !== "AL") {
      controller.moveUp();
    }
    controller.moveUp();
    const zimbabwe = (doc.activeElement as HTMLElement | null)?.dataset.code;
    controller.moveUp();
    const zambia = (doc.activeElement as HTMLElement | null)?.dataset.code;
    controller.apply();

    // Assert
    expect(zimbabwe).toBe("ZW");
    expect(zambia).toBe("ZM");
    expect(onChange).toHaveBeenCalledWith("ZM");
  });

  it("Visitor presses Left and Right: both are inert while the country list is open", () => {
    // Arrange
    const { dom, doc, controller } = setup();
    controller.open();
    const activeBefore = doc.activeElement;
    const indexBefore = controller.activeIndex;
    const left = new dom.window.KeyboardEvent("keydown", {
      key: "ArrowLeft",
      bubbles: true,
      cancelable: true,
    });
    const right = new dom.window.KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });

    // Act
    controller.handleKey(left);
    controller.handleKey(right);

    // Assert
    expect(controller.activeIndex).toBe(indexBefore);
    expect(doc.activeElement).toBe(activeBefore);
    expect(controller.isOpen).toBe(true);
    expect(left.defaultPrevented).toBe(true);
    expect(right.defaultPrevented).toBe(true);
  });

  it("Country name labels and delegated activation: pointer, touch, and keyboard share one confirmation path", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="country-control"></button>
      <div id="country-selector" hidden>
        <ul id="country-list" role="listbox"></ul>
      </div>
    `);
    const doc = dom.window.document;
    const root = doc.getElementById("country-selector") as HTMLElement;
    const control = doc.getElementById("country-control") as HTMLElement;
    const onChange = vi.fn();
    const controller = new CountrySelectorController({
      window: dom.window as unknown as Window,
      document: doc,
      root,
      regions: [
        { code: "ES", name: "Spain" },
        { code: "RU", name: "Russia" },
      ],
      selectedCode: "ES",
      onChange,
    });

    // Act
    controller.open();
    const spain = [...doc.querySelectorAll<HTMLElement>("[data-code]")]
      .find((item) => item.dataset.code === "ES");
    spain?.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    const pointerCall = onChange.mock.calls.length;
    controller.open();
    const russia = [...doc.querySelectorAll<HTMLElement>("[data-code]")]
      .find((item) => item.dataset.code === "RU");
    russia?.dispatchEvent(new dom.window.Event("touchstart", { bubbles: true }));
    russia?.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    const touchCall = onChange.mock.calls.length;
    controller.open();
    controller.moveDown();
    controller.handleKey(new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const keyboardCall = onChange.mock.calls.length;

    // Assert
    expect(spain?.textContent).toBe("Spain (ES)");
    expect(russia?.textContent).toBe("Russia (RU)");
    expect(pointerCall).toBe(1);
    expect(touchCall).toBe(2);
    expect(keyboardCall).toBe(3);
    expect(control).toBe(doc.activeElement);
  });

  it("Persistent selector: repeated region updates add no duplicate document key listeners", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="country-control"></button>
      <div id="country-selector" hidden>
        <ul id="country-list" role="listbox"></ul>
      </div>
    `);
    const doc = dom.window.document;
    const documentListener = vi.spyOn(doc, "addEventListener");
    const controller = new CountrySelectorController({
      window: dom.window as unknown as Window,
      document: doc,
      root: doc.getElementById("country-selector") as HTMLElement,
      regions: [
        { code: "ES", name: "Spain" },
        { code: "RU", name: "Russia" },
      ],
      selectedCode: "ES",
    });

    // Act
    controller.open();
    controller.setRegions([
      { code: "CO", name: "Colombia" },
      { code: "ES", name: "Spain" },
      { code: "RU", name: "Russia" },
    ], "RU");
    controller.close();
    controller.open();
    controller.setRegions([
      { code: "ES", name: "Spain" },
      { code: "RU", name: "Russia" },
    ], "ES");
    const documentKeyListeners = documentListener.mock.calls
      .filter(([type]) => type === "keydown");

    // Assert
    expect(documentKeyListeners).toHaveLength(1);
  });

  it("Atomic confirmation: close, focus, stale-row clearing, and change run in the same path", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="country-control"></button>
      <div id="country-selector" hidden>
        <ul id="country-list" role="listbox"></ul>
      </div>
    `);
    const doc = dom.window.document;
    const root = doc.getElementById("country-selector") as HTMLElement;
    const control = doc.getElementById("country-control") as HTMLElement;
    let callbackState: { hidden: boolean; rows: number; activeId: string | undefined } | null = null;
    const controller = new CountrySelectorController({
      window: dom.window as unknown as Window,
      document: doc,
      root,
      regions: [
        { code: "ES", name: "Spain" },
        { code: "RU", name: "Russia" },
      ],
      selectedCode: "ES",
      onChange: () => {
        callbackState = {
          hidden: Boolean(root.hidden),
          rows: doc.querySelectorAll("[data-code]").length,
          activeId: doc.activeElement?.id,
        };
      },
    });

    // Act
    controller.open();
    controller.moveDown();
    controller.apply();

    // Assert
    expect(callbackState).toEqual({
      hidden: true,
      rows: 0,
      activeId: control.id,
    });
  });
});
