/**
 * Bounded-concurrency task queue with in-flight dedup and a session cache (no DOM).
 *
 * At most `concurrency` workers run at once and each launch is paced `gap` ms (+ up to `jitter`)
 * after the previous one, so a burst of tasks never becomes a burst of requests. Tasks sharing a
 * key share one worker call while in flight, completed results are memoized for the lifetime of the
 * queue, and failures are never cached so a retry can run the worker again.
 */

export const DEFAULT_CONCURRENCY = 3;
export const DEFAULT_GAP = 150;
export const DEFAULT_JITTER = 250;

export interface QueueOptions<T, R> {
  worker: (task: T) => Promise<R> | R;
  concurrency?: number;
  gap?: number;
  jitter?: number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
}

interface Job<T, R> {
  task: T;
  key: string | null;
  resolve: (value: R) => void;
  reject: (reason: unknown) => void;
}

export function createQueue<T, R>(options: QueueOptions<T, R>) {
  const { worker } = options;
  if (typeof worker !== "function") throw new Error("createQueue requires a worker function");
  const concurrency = Math.max(1, Number.isInteger(options.concurrency) ? options.concurrency! : DEFAULT_CONCURRENCY);
  const gap = Number.isFinite(options.gap) ? options.gap! : DEFAULT_GAP;
  const jitter = Number.isFinite(options.jitter) ? options.jitter! : DEFAULT_JITTER;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const random = options.random ?? Math.random;

  const waiting: Job<T, R>[] = [];
  const inFlightByKey = new Map<string, Promise<R>>();
  const cache = new Map<string, R>();
  let active = 0;
  let reserved = 0; // launch slots promised but not yet fired
  let cursor: number | null = null; // timeline position of the last reserved launch

  /** Reserves a paced launch slot per waiting job; the very first launch is immediate. */
  function plan(): void {
    while (active + reserved < concurrency && waiting.length > 0) {
      const job = waiting.shift()!;
      reserved += 1;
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
        start(job);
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
    Promise.resolve()
      .then(() => worker(job.task))
      .then(
        (value) => done(null, value),
        (err) => done(err || new Error("task failed")),
      );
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
    if (index === -1) return false;
    const [job] = waiting.splice(index, 1);
    inFlightByKey.delete(k);
    job!.reject(new Error(`Task cancelled before it started: ${k}`));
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
      return concurrency;
    },
  };
}

export type Queue<T, R> = ReturnType<typeof createQueue<T, R>>;
