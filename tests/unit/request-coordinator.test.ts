import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LimitPolicy } from "../../src/lib/limits";
import {
  RequestCancelledError,
  RequestCoordinator,
  RequestTimeoutError,
} from "../../src/lib/request-coordinator";

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

function deferred<T = string>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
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

describe("request coordinator", () => {
  it("Mixed requests reach the ceiling: A slot becomes available; never starts more than the global maximum", async () => {
    // Arrange
    const policy = new LimitPolicy();
    const gates = new Map<string, Deferred<string>>();
    let active = 0;
    let peak = 0;
    const coordinator = new RequestCoordinator({ policy, gapMs: 0, jitterMs: 0 });

    // Act
    const results = ["a", "b", "c", "d", "e"].map((key) =>
      coordinator.submit({
        key,
        priority: "background",
        execute: async () => {
          active += 1;
          peak = Math.max(peak, active);
          const gate = deferred<string>();
          gates.set(key, gate);
          try {
            return await gate.promise;
          } finally {
            active -= 1;
          }
        },
      }),
    );
    await vi.advanceTimersByTimeAsync(0);

    // Assert
    expect(coordinator.inFlight()).toBe(policy.MAX_CONCURRENCY);
    expect(peak).toBe(policy.MAX_CONCURRENCY);
    for (const key of ["a", "b", "c"]) gates.get(key)?.resolve(key);
    await vi.advanceTimersByTimeAsync(0);
    expect(coordinator.inFlight()).toBe(2);
    for (const key of ["d", "e"]) gates.get(key)?.resolve(key);
    await vi.advanceTimersByTimeAsync(0);
    await expect(Promise.all(results)).resolves.toEqual(["a", "b", "c", "d", "e"]);
  });

  it("A new user action arrives: interactive work precedes waiting background work", async () => {
    // Arrange
    const gates = new Map<string, Deferred<string>>();
    const coordinator = new RequestCoordinator({ policy: new LimitPolicy(), gapMs: 0, jitterMs: 0 });
    const starts: string[] = [];
    const enqueue = (key: string, priority: "interactive" | "background") =>
      coordinator.submit({
        key,
        priority,
        execute: () => {
          starts.push(key);
          const gate = deferred<string>();
          gates.set(key, gate);
          return gate.promise;
        },
      });

    // Act
    const background = ["b1", "b2", "b3"].map((key) => enqueue(key, "background"));
    await vi.advanceTimersByTimeAsync(0);
    const interactive = enqueue("search", "interactive");
    await vi.advanceTimersByTimeAsync(0);
    for (const key of ["b1", "b2", "b3"]) gates.get(key)?.resolve(key);
    await vi.advanceTimersByTimeAsync(0);

    // Assert
    expect(starts[0]).toBe("b1");
    expect(starts[1]).toBe("b2");
    expect(starts[2]).toBe("b3");
    expect(starts.at(-1)).toBe("search");
    gates.get("search")?.resolve("search");
    await vi.advanceTimersByTimeAsync(0);
    await expect(Promise.all([...background, interactive])).resolves.toEqual(["b1", "b2", "b3", "search"]);
  });

  it("Foreground work is continuous: bounded aging starts waiting background work", async () => {
    // Arrange
    const coordinator = new RequestCoordinator({ policy: new LimitPolicy(), gapMs: 0, jitterMs: 0 });
    const gates = new Map<string, Deferred<string>>();
    const starts: string[] = [];
    const enqueue = (key: string, priority: "interactive" | "background") =>
      coordinator.submit({
        key,
        priority,
        execute: () => {
          starts.push(key);
          const gate = deferred<string>();
          gates.set(key, gate);
          return gate.promise;
        },
      });

    // Act
    const activeBackground = ["b1", "b2", "b3"].map((key) => enqueue(key, "background"));
    await vi.advanceTimersByTimeAsync(0);
    const oldBackground = enqueue("background-old", "background");
    const interactive = ["i1", "i2", "i3"].map((key) => enqueue(key, "interactive"));
    await vi.advanceTimersByTimeAsync(0);

    gates.get("b1")?.resolve("b1");
    await vi.advanceTimersByTimeAsync(0);
    gates.get("i1")?.resolve("i1");
    await vi.advanceTimersByTimeAsync(0);
    gates.get("i2")?.resolve("i2");
    await vi.advanceTimersByTimeAsync(0);
    gates.get("i3")?.resolve("i3");
    await vi.advanceTimersByTimeAsync(0);

    for (const key of ["b2", "b3"]) gates.get(key)?.resolve(key);
    gates.get("background-old")?.resolve("background-old");
    await vi.advanceTimersByTimeAsync(0);

    // Assert
    expect(starts.indexOf("background-old")).toBeLessThan(starts.length);
    expect(starts.indexOf("background-old")).toBeGreaterThan(starts.indexOf("i3"));
    await expect(Promise.all([...activeBackground, oldBackground, ...interactive])).resolves.toHaveLength(7);
  });

  it("The same movie is requested twice: deduplicates and caches normalized success", async () => {
    // Arrange
    const coordinator = new RequestCoordinator({ policy: new LimitPolicy(), gapMs: 0, jitterMs: 0 });
    const execute = vi.fn(async () => ({ tmdbId: 949 }));

    // Act
    const first = coordinator.submit({ key: "tmdb:949", execute });
    const second = coordinator.submit({ key: "tmdb:949", execute });
    await vi.advanceTimersByTimeAsync(0);
    const firstValue = await first;
    const secondValue = await second;
    const cached = await coordinator.submit({ key: "tmdb:949", execute });

    // Assert
    expect(firstValue).toEqual({ tmdbId: 949 });
    expect(secondValue).toEqual(firstValue);
    expect(cached).toEqual(firstValue);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("A request fails: removes in-flight and does not cache failures", async () => {
    // Arrange
    const coordinator = new RequestCoordinator({ policy: new LimitPolicy(), gapMs: 0, jitterMs: 0 });
    const execute = vi.fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce("ok");

    // Act
    const failed = coordinator.submit({ key: "retry-key", execute }).catch((error: Error) => error.message);
    await vi.advanceTimersByTimeAsync(0);
    expect(await failed).toBe("boom");
    const retry = coordinator.submit({ key: "retry-key", execute });
    await vi.advanceTimersByTimeAsync(0);

    // Assert
    await expect(retry).resolves.toBe("ok");
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it("A movie changes while Details is loading: invalidates stale tokens", async () => {
    // Arrange
    const gate = deferred<string>();
    const coordinator = new RequestCoordinator({ policy: new LimitPolicy(), gapMs: 0, jitterMs: 0 });
    const firstToken = coordinator.start("details");
    const first = coordinator.submit({
      key: "details:949",
      priority: "interactive",
      token: firstToken,
      execute: (signal) => {
        signal.addEventListener("abort", () => gate.reject(new DOMException("aborted", "AbortError")), { once: true });
        return gate.promise;
      },
    });

    // Act
    await vi.advanceTimersByTimeAsync(0);
    const secondToken = coordinator.start("details");
    const second = coordinator.submit({
      key: "details:1396",
      priority: "interactive",
      token: secondToken,
      execute: async () => "Breaking Bad",
    });

    // Assert
    await expect(first).rejects.toBeInstanceOf(RequestCancelledError);
    await expect(second).resolves.toBe("Breaking Bad");
  });

  it("Timeout and retry are bounded: retries once then rejects", async () => {
    // Arrange
    let attempts = 0;
    const coordinator = new RequestCoordinator({
      policy: new LimitPolicy(),
      gapMs: 0,
      jitterMs: 0,
    });

    // Act
    const pending = coordinator.submit({
      key: "timeout",
      retries: 1,
      execute: () => {
        attempts += 1;
        return new Promise<string>(() => undefined);
      },
      shouldRetry: (error) => error instanceof DOMException,
    });
    const outcome = pending.then(
      () => "resolved",
      (error: unknown) => error,
    );
    await vi.advanceTimersByTimeAsync(10_000);
    await vi.advanceTimersByTimeAsync(10_000);

    // Assert
    expect(attempts).toBe(2);
    expect(await outcome).toBeInstanceOf(RequestTimeoutError);
  });
});
