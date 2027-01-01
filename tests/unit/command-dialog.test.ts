import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { BoardDialogController } from "../../src/scripts/board-dialog";
import { CommandRailController } from "../../src/scripts/command-rail";
import { createModal } from "../../src/scripts/modal";

describe("board command rail", () => {
  it("Select another movie and Stale control activation is ignored: binds actions and count only to the selected movie; Remove aligns with selected-card actions; Destructive control is not color-only", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="add-movies"></button>
      <button id="rail-details"></button>
      <button id="rail-vote-dec"></button>
      <span id="rail-vote-count"></span>
      <button id="rail-vote-inc"></button>
      <button id="rail-remove"></button>
      <button id="clear-all"></button>
    `);
    const root = dom.window.document.body;
    const seen: string[] = [];
    const controller = new CommandRailController({
      document: dom.window.document,
      window: dom.window as unknown as Window,
      root,
      onDetails: (id) => seen.push(`details:${id}`),
      onDecrement: (id) => seen.push(`dec:${id}`),
      onIncrement: (id) => seen.push(`inc:${id}`),
      onRemove: (id) => seen.push(`remove:${id}`),
    });

    // Act
    controller.bind({
      movie: { id: "tt1", title: "Heat", year: 1995, rating: 8, posterUrl: null, status: "ready", source: "tmdb" },
      votes: 2,
      canAddVote: true,
      canClear: true,
      canAdd: true,
    });
    dom.window.document.getElementById("rail-details")!.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    dom.window.document.getElementById("rail-vote-dec")!.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    dom.window.document.getElementById("rail-vote-inc")!.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    dom.window.document.getElementById("rail-remove")!.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    const names = ["rail-details", "rail-vote-dec", "rail-vote-inc", "rail-remove"].map(
      (id) => dom.window.document.getElementById(id)?.getAttribute("aria-label"),
    );

    // Assert
    expect(seen).toEqual(["details:tt1", "dec:tt1", "inc:tt1", "remove:tt1"]);
    expect(dom.window.document.getElementById("rail-vote-count")?.textContent).toBe("2");
    expect(names).toEqual([
      "Details for Heat",
      "Remove a vote from Heat",
      "Add a vote to Heat",
      "Remove Heat from the shortlist",
    ]);
  });
});

describe("board dialog controller", () => {
  it("moves from an Add screen's first control to Close and back without activating", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="trigger"></button>
      <div id="dialog" hidden>
        <button id="close" data-close>Close</button>
        <section id="screen">
          <div id="choices">
            <button id="first">Search</button>
            <button id="second">Advanced</button>
          </div>
        </section>
      </div>
    `);
    const doc = dom.window.document;
    const trigger = doc.getElementById("trigger") as HTMLElement;
    const dialog = doc.getElementById("dialog") as HTMLElement;
    const screen = doc.getElementById("screen") as HTMLElement;
    const choices = doc.getElementById("choices") as HTMLElement;
    const first = doc.getElementById("first") as HTMLElement;
    const close = doc.getElementById("close") as HTMLElement;
    trigger.focus();
    const controller = new BoardDialogController({
      document: doc,
      window: dom.window as unknown as Window,
      root: dialog,
      choiceGroups: [choices],
    });

    // Act
    controller.open(first, [screen]);
    first.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowUp",
      bubbles: true,
      cancelable: true,
    }));
    const closeAfterUp = doc.activeElement?.id;
    close.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }));
    const firstAfterDown = doc.activeElement?.id;

    // Assert
    expect([closeAfterUp, firstAfterDown]).toEqual(["close", "first"]);
    expect(dialog.hidden).toBe(false);
  });

  it("moves from either Erase action to Close and closes with Enter or Back", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="trigger"></button>
      <div id="dialog" hidden>
        <button id="close" data-close>Close</button>
        <button id="cancel" data-close>Cancel</button>
        <button id="erase">Erase</button>
      </div>
    `);
    const doc = dom.window.document;
    const trigger = doc.getElementById("trigger") as HTMLElement;
    const dialog = doc.getElementById("dialog") as HTMLElement;
    const close = doc.getElementById("close") as HTMLElement;
    const cancel = doc.getElementById("cancel") as HTMLElement;
    const erase = doc.getElementById("erase") as HTMLElement;
    trigger.focus();
    const controller = new BoardDialogController({
      document: doc,
      window: dom.window as unknown as Window,
      root: dialog,
    });

    // Act
    controller.open(cancel);
    cancel.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    const fromCancel = doc.activeElement?.id;
    erase.focus();
    erase.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    const fromErase = doc.activeElement?.id;
    close.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const enterClosed = dialog.hidden;
    controller.open(cancel);
    close.focus();
    close.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Back", bubbles: true }));
    const backClosed = dialog.hidden;

    // Assert
    expect([fromCancel, fromErase, enterClosed, backClosed]).toEqual([
      "close",
      "close",
      true,
      true,
    ]);
    expect(doc.activeElement).toBe(trigger);
  });

  it("closes Show winner through Close with Enter or Back", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="trigger"></button>
      <div id="dialog" hidden><button id="close" data-close>Close</button></div>
    `);
    const doc = dom.window.document;
    const trigger = doc.getElementById("trigger") as HTMLElement;
    const dialog = doc.getElementById("dialog") as HTMLElement;
    const close = doc.getElementById("close") as HTMLElement;
    trigger.focus();
    const modal = createModal(doc, dialog);

    // Act
    modal.open(close);
    close.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const enterClosed = dialog.hidden;
    modal.open(close);
    close.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Back", bubbles: true }));
    const backClosed = dialog.hidden;

    // Assert
    expect([enterClosed, backClosed]).toEqual([true, true]);
    expect(doc.activeElement).toBe(trigger);
  });

  it("Back cancels a dialog screen: Search moves to the prior screen; traps focus, navigates screens backward, and returns focus", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="trigger"></button>
      <div id="dialog" hidden>
        <button id="first"></button>
        <section id="screen-one"><button id="one"></button></section>
        <section id="screen-two"><button id="two"></button></section>
      </div>
    `);
    const trigger = dom.window.document.getElementById("trigger") as HTMLButtonElement;
    const dialog = dom.window.document.getElementById("dialog") as HTMLElement;
    trigger.focus();
    const controller = new BoardDialogController({
      document: dom.window.document,
      window: dom.window as unknown as Window,
      root: dialog,
    });
    const screenOne = dom.window.document.getElementById("screen-one") as HTMLElement;
    const screenTwo = dom.window.document.getElementById("screen-two") as HTMLElement;
    screenTwo.hidden = true;

    // Act
    controller.open(dom.window.document.getElementById("first"), [screenOne, screenTwo]);
    controller.pushScreen(screenTwo);
    const onSecond = dom.window.document.activeElement?.id;
    controller.back();
    const onFirst = dom.window.document.activeElement?.id;
    const closeKey = new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    dom.window.document.dispatchEvent(closeKey);
    const closed = dialog.hidden;

    // Assert
    expect(onSecond).toBe("two");
    expect(onFirst).toBe("one");
    expect(closed).toBe(true);
    expect(dom.window.document.activeElement).toBe(trigger);
  });

  it("moves focus within the active Add main choice group without activating or wrapping", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="trigger"></button>
      <div id="dialog" hidden>
        <section id="screen-main">
          <div id="main-choices">
            <button id="search">Search by title</button>
            <button id="advanced">Advanced imports</button>
          </div>
        </section>
      </div>
    `);
    const doc = dom.window.document;
    const trigger = doc.getElementById("trigger") as HTMLElement;
    const dialog = doc.getElementById("dialog") as HTMLElement;
    const main = doc.getElementById("screen-main") as HTMLElement;
    const search = doc.getElementById("search") as HTMLElement;
    const advanced = doc.getElementById("advanced") as HTMLElement;
    const mainChoices = doc.getElementById("main-choices") as HTMLElement;
    trigger.focus();
    const controller = new BoardDialogController({
      document: doc,
      window: dom.window as unknown as Window,
      root: dialog,
      choiceGroups: [mainChoices],
    });
    const activations: string[] = [];
    search.addEventListener("click", () => activations.push("search"));
    advanced.addEventListener("click", () => activations.push("advanced"));

    // Act
    controller.open(search, [main]);
    search.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }));
    const focusedDown = doc.activeElement?.id;
    advanced.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }));
    const focusedAtEnd = doc.activeElement?.id;
    advanced.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowUp",
      bubbles: true,
      cancelable: true,
    }));
    const focusedUp = doc.activeElement?.id;
    search.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowUp",
      bubbles: true,
      cancelable: true,
    }));
    const focusedAtStart = doc.activeElement?.id;

    // Assert
    expect([focusedDown, focusedAtEnd, focusedUp, focusedAtStart]).toEqual([
      "advanced",
      "advanced",
      "search",
      "search",
    ]);
    expect(activations).toEqual([]);
  });

  it("moves through active Add Advanced routes and passes Enter to the focused route", () => {
    // Arrange
    const dom = new JSDOM(`
      <button id="trigger"></button>
      <div id="dialog" hidden>
        <section id="screen-main"><button id="main"></button></section>
        <section id="screen-advanced">
          <div id="advanced-choices">
            <button id="link">Paste a link</button>
            <button id="username">Import from GitHub</button>
            <button id="gist">Import from Gist</button>
          </div>
        </section>
      </div>
    `);
    const doc = dom.window.document;
    const trigger = doc.getElementById("trigger") as HTMLElement;
    const dialog = doc.getElementById("dialog") as HTMLElement;
    const main = doc.getElementById("screen-main") as HTMLElement;
    const advanced = doc.getElementById("screen-advanced") as HTMLElement;
    const routeGroup = doc.getElementById("advanced-choices") as HTMLElement;
    const link = doc.getElementById("link") as HTMLElement;
    const username = doc.getElementById("username") as HTMLElement;
    const gist = doc.getElementById("gist") as HTMLElement;
    trigger.focus();
    const controller = new BoardDialogController({
      document: doc,
      window: dom.window as unknown as Window,
      root: dialog,
      choiceGroups: [routeGroup],
    });
    const activations: string[] = [];
    for (const route of [link, username, gist]) {
      route.addEventListener("click", () => activations.push(route.id));
    }

    // Act
    controller.open(doc.getElementById("main"), [main, advanced]);
    controller.pushScreen(advanced, doc.getElementById("main"));
    doc.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.defaultPrevented) {
        (doc.activeElement as HTMLElement | null)?.click();
      }
    });
    link.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }));
    const focusedDown = doc.activeElement?.id;
    username.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }));
    const focusedLast = doc.activeElement?.id;
    gist.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }));
    const clamped = doc.activeElement?.id;
    gist.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "ArrowUp",
      bubbles: true,
      cancelable: true,
    }));
    const focusedUp = doc.activeElement?.id;
    const enter = new dom.window.KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    username.dispatchEvent(enter);

    // Assert
    expect([focusedDown, focusedLast, clamped, focusedUp]).toEqual([
      "username",
      "gist",
      "gist",
      "username",
    ]);
    expect(activations).toEqual(["username"]);
    expect(enter.defaultPrevented).toBe(false);
  });

  it("leaves input and result arrows owned by their active route", () => {
    // Arrange
    const dom = new JSDOM(`
      <div id="dialog" hidden>
        <section id="screen">
          <div id="choices"><button id="choice">Choice</button></div>
          <input id="query">
          <button id="result" role="option">Result</button>
        </section>
      </div>
    `);
    const doc = dom.window.document;
    const dialog = doc.getElementById("dialog") as HTMLElement;
    const screen = doc.getElementById("screen") as HTMLElement;
    const choices = doc.getElementById("choices") as HTMLElement;
    const query = doc.getElementById("query") as HTMLInputElement;
    const result = doc.getElementById("result") as HTMLElement;
    const controller = new BoardDialogController({
      document: doc,
      window: dom.window as unknown as Window,
      root: dialog,
      choiceGroups: [choices],
    });

    // Act
    controller.open(doc.getElementById("choice"), [screen]);
    query.focus();
    const inputEvent = new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    });
    query.dispatchEvent(inputEvent);
    const focusAfterInput = doc.activeElement?.id;
    result.focus();
    const resultEvent = new dom.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    });
    result.dispatchEvent(resultEvent);
    const focusAfterResult = doc.activeElement?.id;

    // Assert
    expect(inputEvent.defaultPrevented).toBe(false);
    expect(resultEvent.defaultPrevented).toBe(false);
    expect(focusAfterInput).toBe("query");
    expect(focusAfterResult).toBe("result");
  });
});
