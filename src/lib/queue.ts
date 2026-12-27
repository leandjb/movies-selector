/**
 * Bounded-concurrency task queue with in-flight dedup and a session cache (no DOM).
 *
 * At most `concurrency` workers run at once and each launch is paced `gap` ms (+ up to `jitter`)
 * after the previous one, so a burst of tasks never becomes a burst of requests. Tasks sharing a
 * key share one worker call while in flight, completed results are memoized for the lifetime of the
 * queue, and failures are never cached so a retry can run the worker again.
 */

import { limits } from "./limits";
import { RequestCoordinator } from "./request-coordinator";

export const DEFAULT_CONCURRENCY = limits.MAX_CONCURRENCY;
export const DEFAULT_GAP = 150;
export const DEFAULT_JITTER = 250;

export interface QueueOptions<T, R> {
  worker: (task: T) => Promise<R> | R;
  concurrency?: number;
  gap?: number;
  jitter?: number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  timeoutMs?: number;
  retries?: number;
  coordinator?: RequestCoordinator;
}

interface Job<T, R> {
  task: T;
  key: string | null;
  resolve: (value: R) => void;
  reject: (reason: unknown) => void;
  cancelled?: boolean;
}

export function createQueue<T, R>(options: QueueOptions<T, R>) {
  const { worker } = options;
  if (typeof worker !== "function") throw new Error("createQueue requires a worker function");
  if (options.coordinator) {
    const coordinator = options.coordinator;
    const retries = Math.min(
      Math.max(0, Number.isInteger(options.retries) ? options.retries! : 0),
      limits.MAX_RETRIES_PER_SOURCE,
    );
    const enqueue = (task: T, key?: string | null): Promise<R> => {
      const dedupeKey = key === undefined || key === null ? null : String(key);
      if (dedupeKey === null) {
        return coordinator.submit<R>({
          key: `task:${String(task)}`,
          priority: "background",
          execute: () => worker(task),
          retries,
        });
      }
      return coordinator.submit<R>({
        key: dedupeKey,
        priority: "background",
        execute: () => worker(task),
        retries,
      });
    };
    return {
      enqueue,
      cancel: (key: string | null | undefined) => key == null ? false : coordinator.cancel(String(key)),
      inFlight: () => coordinator.inFlight(),
      pending: () => coordinator.pending(),
      has: (key: string) => coordinator.has(String(key)),
      clearCache: () => coordinator.clearCache(),
      get concurrency() {
        return limits.MAX_CONCURRENCY;
      },
    };
  }
  const concurrency = Math.max(1, Number.isInteger(options.concurrency) ? options.concurrency! : DEFAULT_CONCURRENCY);
  const boundedConcurrency = Math.min(concurrency, limits.MAX_CONCURRENCY);
  const gap = Number.isFinite(options.gap) ? options.gap! : DEFAULT_GAP;
  const jitter = Number.isFinite(options.jitter) ? options.jitter! : DEFAULT_JITTER;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const random = options.random ?? Math.random;
  const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs! : limits.REQUEST_TIMEOUT_MS;
  const retries = Math.min(
    Math.max(0, Number.isInteger(options.retries) ? options.retries! : 0),
    limits.MAX_RETRIES_PER_SOURCE,
  );

  const waiting: Job<T, R>[] = [];
  const inFlightByKey = new Map<string, Promise<R>>();
  const cache = new Map<string, R>();
  const reservedJobs = new Set<Job<T, R>>();
  let active = 0;
  let reserved = 0; // launch slots promised but not yet fired
  let cursor: number | null = null; // timeline position of the last reserved launch

  /** Reserves a paced launch slot per waiting job; the very first launch is immediate. */
  function plan(): void {
    while (active + reserved < boundedConcurrency && waiting.length > 0) {
      const job = waiting.shift()!;
      reserved += 1;
      reservedJobs.add(job);
      const now = Date.now();
      let delay = 0;
      if (cursor === null) {
        cursor = now;
      } else {
        const spread = jitter > 0 ? random() * jitter : 0;
        delay = Math.max(0, gap + spread - (now - cursor));
        cursor = now + delay;
      }
      void sleep(delay).then(() => {
        reserved -= 1;
        reservedJobs.delete(job);
        if (!job.cancelled) start(job);
      });
    }
  }

  function start(job: Job<T, R>): void {
    active += 1;
    const done = (err: unknown, value?: R): void => {
      active -= 1;
      if (job.key !== null) inFlightByKey.delete(job.key);
      if (err) {
        job.reject(err);
      } else {
        if (job.key !== null) cache.set(job.key, value as R);
        job.resolve(value as R);
      }
      plan();
    };
    const runAttempt = (attempt: number): void => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeout = new Promise<{ timedOut: true }>((resolve) => {
        timer = setTimeout(() => resolve({ timedOut: true }), timeoutMs);
      });
      Promise.race([
        Promise.resolve().then(() => worker(job.task)).then((value) => ({ value })),
        timeout,
      ])
        .then(
          (outcome) => {
            if (timer !== undefined) clearTimeout(timer);
            if ("timedOut" in outcome) {
              if (attempt < retries) runAttempt(attempt + 1);
              else done(new Error("timed out"));
              return;
            }
            done(null, outcome.value);
          },
          (err) => {
            if (timer !== undefined) clearTimeout(timer);
            if (attempt < retries) runAttempt(attempt + 1);
            else done(err || new Error("task failed"));
          },
        );
    };
    runAttempt(0);
  }

  function enqueue(task: T, key?: string | null): Promise<R> {
    const dedupeKey = key === undefined || key === null ? null : String(key);
    if (dedupeKey !== null) {
      if (cache.has(dedupeKey)) return Promise.resolve(cache.get(dedupeKey) as R);
      const running = inFlightByKey.get(dedupeKey);
      if (running) return running;
    }
    let resolve!: (value: R) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<R>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    if (dedupeKey !== null) inFlightByKey.set(dedupeKey, promise);
    waiting.push({ task, key: dedupeKey, resolve, reject });
    plan();
    return promise;
  }

  /** Drops a job that has not started yet; its promise rejects. */
  function cancel(key: string | null | undefined): boolean {
    if (key === undefined || key === null) return false;
    const k = String(key);
    const index = waiting.findIndex((j) => j.key === k);
    if (index >= 0) {
      const [job] = waiting.splice(index, 1);
      job!.cancelled = true;
      inFlightByKey.delete(k);
      job!.reject(new Error(`Task cancelled before it started: ${k}`));
      return true;
    }
    const reserved = [...reservedJobs].find((job) => job.key === k);
    if (!reserved) return false;
    reserved.cancelled = true;
    reservedJobs.delete(reserved);
    inFlightByKey.delete(k);
    reserved.reject(new Error(`Task cancelled before it started: ${k}`));
    return true;
  }

  return {
    enqueue,
    cancel,
    inFlight: () => active,
    pending: () => waiting.length,
    has: (key: string) => cache.has(String(key)),
    clearCache: () => cache.clear(),
    get concurrency() {
      return boundedConcurrency;
    },
  };
}

export type Queue<T, R> = ReturnType<typeof createQueue<T, R>>;
