import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createQueue } from "../../src/lib/queue";

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (v: T) => void;
  reject: (e: unknown) => void;
}
function deferred<T = string>(): Deferred<T> {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("queue", () => {
  it("Bulk import fills the concurrency window and never exceeds it", async () => {
    // Arrange
    const pending = new Map<string, Deferred<string>>();
    let inFlight = 0;
    let peak = 0;
    const queue = createQueue<string, string>({
      concurrency: 3,
      gap: 0,
      jitter: 0,
      worker: async (id) => {
        inFlight += 1;
        peak = Math.max(peak, inFlight);
        const d = deferred();
        pending.set(id, d);
        try {
          return await d.promise;
        } finally {
          inFlight -= 1;
        }
      },
    });

    // Act
    const results = ["a", "b", "c", "d", "e"].map((id) => queue.enqueue(id, id));
    await vi.advanceTimersByTimeAsync(0);
    const firstWindow = [...pending.keys()];
    for (const id of ["a", "b", "c", "d", "e"]) {
      await vi.advanceTimersByTimeAsync(0);
      pending.get(id)?.resolve(id.toUpperCase());
    }
    await vi.advanceTimersByTimeAsync(0);

    // Assert
    expect(firstWindow).toEqual(["a", "b", "c"]);
    expect(peak).toBe(3);
    await expect(Promise.all(results)).resolves.toEqual(["A", "B", "C", "D", "E"]);
  });

  it("starts the first task immediately and paces later starts by the gap plus jitter", async () => {
    // Arrange
    const starts: number[] = [];
    const queue = createQueue<string, string>({
      concurrency: 3,
      gap: 100,
      jitter: 50,
      random: () => 0.5,
      worker: async (id) => {
        starts.push(Date.now());
        return id;
      },
    });

    // Act
    const all = Promise.all(["a", "b", "c"].map((id) => queue.enqueue(id, id)));
    await vi.advanceTimersByTimeAsync(1000);
    await all;

    // Assert
    expect(starts).toEqual([0, 125, 250]);
  });

  it("Concurrent fetches for the same movie share one request", async () => {
    // Arrange
    const worker = vi.fn(async (id: string) => `details:${id}`);
    const queue = createQueue<string, string>({ worker, concurrency: 2, gap: 0, jitter: 0 });

    // Act
    const first = queue.enqueue("tt1", "tt1");
    const second = queue.enqueue("tt1", "tt1");
    await vi.advanceTimersByTimeAsync(0);

    // Assert
    expect(await first).toBe("details:tt1");
    expect(await second).toBe("details:tt1");
    expect(worker).toHaveBeenCalledTimes(1);
  });

  it("A re-added movie is served from cache without another request", async () => {
    // Arrange
    const worker = vi.fn(async (id: string) => `details:${id}`);
    const queue = createQueue<string, string>({ worker, gap: 0, jitter: 0 });
    const first = queue.enqueue("tt1", "tt1");
    await vi.advanceTimersByTimeAsync(0);
    await first;

    // Act
    const again = await queue.enqueue("tt1", "tt1");

    // Assert
    expect(again).toBe("details:tt1");
    expect(worker).toHaveBeenCalledTimes(1);
    expect(queue.has("tt1")).toBe(true);
  });

  it("does not cache failures so a retry runs the worker again", async () => {
    // Arrange
    const worker = vi.fn<(id: string) => Promise<string>>().mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce("ok");
    const queue = createQueue<string, string>({ worker, gap: 0, jitter: 0 });
    const failed = queue.enqueue("tt1", "tt1").catch((e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(0);

    // Act
    const failure = await failed;
    const retry = queue.enqueue("tt1", "tt1");
    await vi.advanceTimersByTimeAsync(0);

    // Assert
    expect(failure).toBe("boom");
    expect(await retry).toBe("ok");
    expect(worker).toHaveBeenCalledTimes(2);
  });

  it("cancels a job that has not started and rejects its promise", async () => {
    // Arrange
    const gate = deferred();
    const worker = vi.fn((id: string) => (id === "a" ? gate.promise : Promise.resolve(id)));
    const queue = createQueue<string, string>({ worker, concurrency: 1, gap: 0, jitter: 0 });
    const running = queue.enqueue("a", "a");
    const waiting = queue.enqueue("b", "b").catch((e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(0);

    // Act
    const cancelledWaiting = queue.cancel("b");
    const cancelledRunning = queue.cancel("a");
    gate.resolve("done");
    await running;

    // Assert
    expect(cancelledWaiting).toBe(true);
    expect(cancelledRunning).toBe(false);
    expect(await waiting).toContain("cancelled");
    expect(worker).toHaveBeenCalledTimes(1);
    expect(queue.cancel(null)).toBe(false);
  });

  it("reports in-flight and pending counts and clears its cache on demand", async () => {
    // Arrange
    const gate = deferred();
    const queue = createQueue<string, string>({ worker: () => gate.promise, concurrency: 1, gap: 0, jitter: 0 });
    const a = queue.enqueue("a", "a");
    queue.enqueue("b", "b");
    await vi.advanceTimersByTimeAsync(0);

    // Act
    const counts = { inFlight: queue.inFlight(), pending: queue.pending(), concurrency: queue.concurrency };
    gate.resolve("x");
    await a;
    queue.clearCache();

    // Assert
    expect(counts).toEqual({ inFlight: 1, pending: 1, concurrency: 1 });
    expect(queue.has("a")).toBe(false);
  });

  it("runs tasks enqueued without a key and rejects a worker-less queue", async () => {
    // Arrange
    const queue = createQueue<number, number>({ worker: async (n) => n * 2, gap: 0, jitter: 0 });

    // Act
    const result = queue.enqueue(21);
    await vi.advanceTimersByTimeAsync(0);

    // Assert
    expect(await result).toBe(42);
    expect(() => createQueue({} as never)).toThrow("worker");
  });
});
