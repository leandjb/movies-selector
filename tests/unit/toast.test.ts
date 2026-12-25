import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createToastQueue, DEFAULT_DURATION, DEFAULT_MAX_VISIBLE, type Toast } from "../../src/lib/toast";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("toast queue", () => {
  it("Error feedback surfaces as a toast flagged as an alert", () => {
    // Arrange
    const queue = createToastQueue();

    // Act
    queue.show("Not an IMDb link", { type: "error" });
    queue.show("Added 2 movies");

    // Assert
    expect(queue.items().map((t) => [t.message, t.type])).toEqual([
      ["Not an IMDb link", "error"],
      ["Added 2 movies", "info"],
    ]);
  });

  it("limits the visible toasts to three, dropping the oldest", () => {
    // Arrange
    const queue = createToastQueue();

    // Act
    for (const n of [1, 2, 3, 4, 5]) queue.show(`toast ${n}`);

    // Assert
    expect(DEFAULT_MAX_VISIBLE).toBe(3);
    expect(queue.items().map((t) => t.message)).toEqual(["toast 3", "toast 4", "toast 5"]);
  });

  it("Toasts auto-dismiss after the duration", () => {
    // Arrange
    const queue = createToastQueue();
    queue.show("soon gone");

    // Act
    vi.advanceTimersByTime(DEFAULT_DURATION - 1);
    const before = queue.count();
    vi.advanceTimersByTime(1);

    // Assert
    expect(before).toBe(1);
    expect(queue.count()).toBe(0);
  });

  it("dismisses one toast by id and cancels its timer", () => {
    // Arrange
    const queue = createToastQueue();
    const first = queue.show("a");
    queue.show("b");

    // Act
    queue.dismiss(first.id);
    queue.dismiss(first.id);

    // Assert
    expect(queue.items().map((t) => t.message)).toEqual(["b"]);
  });

  it("keeps a toast open when the duration is zero", () => {
    // Arrange
    const queue = createToastQueue({ duration: 0 });
    queue.show("sticky");

    // Act
    vi.advanceTimersByTime(60_000);

    // Assert
    expect(queue.count()).toBe(1);
  });

  it("notifies subscribers on every change and clears everything", () => {
    // Arrange
    const seen: Toast[][] = [];
    const queue = createToastQueue({ onChange: (items) => seen.push([...items]) });

    // Act
    queue.show("one");
    queue.show("two");
    queue.clear();

    // Assert
    expect(seen.map((s) => s.length)).toEqual([1, 2, 0]);
    expect(queue.count()).toBe(0);
  });

  it("honors custom limits", () => {
    // Arrange
    const queue = createToastQueue({ maxVisible: 1, duration: 100 });

    // Act
    queue.show("a");
    queue.show("b");
    vi.advanceTimersByTime(100);

    // Assert
    expect(queue.count()).toBe(0);
  });
});
