import { JSDOM } from "jsdom";
import { describe, expect, it, vi } from "vitest";
import type { TallyResult, WinnerRow } from "../../src/lib/winner";
import { WinnerResultsController } from "../../src/scripts/winner-results-controller";
import type { Modal } from "../../src/scripts/modal";

function winnerRow(index: number, votes = 1): WinnerRow {
  return {
    id: `movie-${index}`,
    title: `Movie ${index}`,
    year: 2000 + index,
    posterUrl: `https://image.test/${index}.jpg`,
    votes,
    pct: votes,
  };
}

function successful(rows: WinnerRow[], winnerId = rows[0]!.id): Extract<TallyResult, { ok: true }> {
  return { ok: true, total: rows.reduce((sum, row) => sum + row.votes, 0), winnerId, rows };
}

function setup(getResult: () => TallyResult) {
  const dom = new JSDOM(`
    <button id="origin"></button>
    <section id="winner-modal" hidden>
      <button id="winner-close" data-close></button>
      <div id="winner-results-body">
        <img id="winner-poster">
        <p id="winner-label">Winner</p>
        <h3 id="winner-title"></h3>
        <p id="winner-year"></p>
        <span id="winner-votes"></span>
        <span id="winner-share"></span>
        <ol id="winner-rows"></ol>
      </div>
    </section>
  `);
  const document = dom.window.document;
  const root = document.getElementById("winner-modal") as HTMLElement;
  const modal: Modal = {
    open: vi.fn((initialFocus?: HTMLElement | null) => {
      root.hidden = false;
      initialFocus?.focus();
    }),
    close: vi.fn(() => {
      root.hidden = true;
    }),
    isOpen: vi.fn(() => !root.hidden),
  };
  const controller = new WinnerResultsController({
    document,
    window: dom.window as unknown as Window,
    root,
    modal,
    getResult,
  });
  return { controller, document, modal, root, window: dom.window };
}

describe("WinnerResultsController", () => {
  it("renders a bounded ranking in tally order and recalculates every open", () => {
    // Arrange
    const firstRows = Array.from({ length: 12 }, (_, index) => winnerRow(index + 1, 12 - index));
    const secondRows = [winnerRow(20, 8), winnerRow(21, 4)];
    const getResult = vi.fn<() => TallyResult>()
      .mockReturnValueOnce(successful(firstRows, "movie-2"))
      .mockReturnValueOnce(successful(secondRows));
    const harness = setup(getResult);

    // Act
    harness.controller.open();
    const firstIds = [...harness.document.querySelectorAll<HTMLElement>("#winner-rows .winner-row")]
      .map((row) => row.dataset.id);
    const firstWinner = harness.document.querySelector("#winner-title")?.textContent;
    harness.controller.handleModalClose();
    harness.controller.open();
    const secondIds = [...harness.document.querySelectorAll<HTMLElement>("#winner-rows .winner-row")]
      .map((row) => row.dataset.id);
    const refreshed = {
      title: harness.document.querySelector("#winner-title")?.textContent,
      votes: harness.document.querySelector("#winner-votes")?.textContent,
      share: harness.document.querySelector("#winner-share")?.textContent,
      poster: harness.document.querySelector<HTMLImageElement>("#winner-poster")?.src,
    };

    // Assert
    expect(firstIds).toEqual(firstRows.slice(0, 9).map((row) => row.id));
    expect(firstWinner).toBe("Movie 2");
    expect(secondIds).toEqual(["movie-20", "movie-21"]);
    expect(refreshed).toEqual({
      title: "Movie 20",
      votes: "8 votes",
      share: "8%",
      poster: "https://image.test/20.jpg",
    });
    expect(getResult).toHaveBeenCalledTimes(2);
    expect(harness.modal.open).toHaveBeenCalledTimes(2);
  });

  it("cleans reveal-only state and returns a blocked tally without opening", () => {
    // Arrange
    const blocked: TallyResult = { ok: false, reason: "missing-votes", remaining: 2 };
    const harness = setup(() => blocked);
    harness.root.classList.add("is-revealing");
    const body = harness.document.getElementById("winner-results-body") as HTMLElement;
    body.scrollTop = 240;

    // Act
    const result = harness.controller.open();
    harness.controller.handleModalClose();

    // Assert
    expect(result).toEqual(blocked);
    expect(harness.root.classList.contains("is-revealing")).toBe(false);
    expect(body.scrollTop).toBe(0);
    expect(harness.modal.open).not.toHaveBeenCalled();
  });

  it("scrolls the single result body with Up and Down through injected dependencies", () => {
    // Arrange
    const harness = setup(() => successful([winnerRow(1)]));
    Object.defineProperty(harness.window, "innerHeight", { configurable: true, value: 500 });
    harness.controller.open();
    const body = harness.document.getElementById("winner-results-body") as HTMLElement;
    const down = new harness.window.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    });
    const up = new harness.window.KeyboardEvent("keydown", {
      key: "ArrowUp",
      bubbles: true,
      cancelable: true,
    });

    // Act
    harness.document.getElementById("winner-close")!.dispatchEvent(down);
    const afterDown = body.scrollTop;
    harness.document.getElementById("winner-close")!.dispatchEvent(up);

    // Assert
    expect(afterDown).toBe(100);
    expect(body.scrollTop).toBe(0);
    expect(down.defaultPrevented).toBe(true);
    expect(up.defaultPrevented).toBe(true);
  });
});
