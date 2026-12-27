import { LimitPolicy, limits } from "./limits";

export type RequestPriority = "interactive" | "background";

export class RequestCancelledError extends DOMException {
  constructor(message = "request cancelled") {
    super(message, "AbortError");
  }
}

export class RequestTimeoutError extends DOMException {
  constructor(message = "request timed out") {
    super(message, "TimeoutError");
  }
}

export class RequestQueueLimitError extends Error {
  constructor(readonly limit: number) {
    super(`request queue exceeds the configured limit of ${limit}`);
  }
}

export class RequestToken {
  readonly controller = new AbortController();

  constructor(
    readonly surface: string,
    readonly id: number,
  ) {}

  get signal(): AbortSignal {
    return this.controller.signal;
  }

  get aborted(): boolean {
    return this.controller.signal.aborted;
  }

  isCurrent(coordinator: RequestCoordinator): boolean {
    return coordinator.isTokenCurrent(this);
  }

  abort(): void {
    this.controller.abort();
  }
}

export interface CoordinatorRequest<T> {
  key: string;
  priority?: RequestPriority;
  surface?: string;
  token?: RequestToken;
  execute: (signal: AbortSignal) => Promise<T> | T;
  retries?: number;
  shouldRetry?: (error: unknown, attempt: number) => boolean;
  retryDelayMs?: (error: unknown, attempt: number) => number;
  cache?: boolean;
}

export interface RequestCoordinatorOptions {
  policy?: LimitPolicy;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  now?: () => number;
  gapMs?: number;
  jitterMs?: number;
}

interface WaitingJob {
  key: string;
  priority: RequestPriority;
  token: RequestToken | null;
  consumers: Set<RequestToken>;
  execute: (signal: AbortSignal) => Promise<unknown> | unknown;
  retries: number;
  shouldRetry: (error: unknown, attempt: number) => boolean;
  retryDelayMs: (error: unknown, attempt: number) => number;
  cache: boolean;
  promise: Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
  cancelled: boolean;
}

interface SharedEntry {
  controller: AbortController;
  promise: Promise<unknown>;
  consumers: Set<RequestToken>;
  cancelled: boolean;
  job: WaitingJob;
}

export class RequestCoordinator {
  readonly fetch: typeof fetch;
  private readonly policy: LimitPolicy;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly random: () => number;
  private readonly now: () => number;
  private readonly gapMs: number;
  private readonly jitterMs: number;
  private readonly waitingInteractive: WaitingJob[] = [];
  private readonly waitingBackground: WaitingJob[] = [];
  private readonly waitingByKey = new Map<string, WaitingJob>();
  private readonly inFlightByKey = new Map<string, SharedEntry>();
  private readonly cache = new Map<string, unknown>();
  private readonly reservedJobs = new Set<WaitingJob>();
  private readonly currentTokens = new Map<string, RequestToken>();
  private active = 0;
  private reserved = 0;
  private cursor: number | null = null;
  private backgroundLaunchesSinceProgress = 0;
  private tokenGeneration = 0;

  constructor(options: RequestCoordinatorOptions = {}) {
    this.policy = options.policy ?? limits;
    this.fetch = options.fetch ?? ((...args) => globalThis.fetch(...args));
    this.sleep = options.sleep ?? ((ms) =>
      ms === 0 ? Promise.resolve() : new Promise<void>((resolve) => setTimeout(resolve, ms)));
    this.random = options.random ?? Math.random;
    this.now = options.now ?? Date.now;
    this.gapMs = options.gapMs ?? this.policy.REQUEST_PACING_MS;
    this.jitterMs = options.jitterMs ?? this.policy.REQUEST_PACING_JITTER_MS;
  }

  start(surface: string): RequestToken {
    const previous = this.currentTokens.get(surface);
    previous?.abort();
    if (previous) this.invalidateConsumers(new Set([previous]));
    this.tokenGeneration += 1;
    const token = new RequestToken(surface, this.tokenGeneration);
    this.currentTokens.set(surface, token);
    return token;
  }

  invalidate(surface: string): void {
    const token = this.currentTokens.get(surface);
    if (!token) return;
    token.abort();
    this.currentTokens.delete(surface);
    this.invalidateConsumers(new Set([token]));
  }

  isTokenCurrent(token: RequestToken): boolean {
    return this.currentTokens.get(token.surface) === token && !token.aborted;
  }

  submit<T>(request: CoordinatorRequest<T>): Promise<T> {
    const key = String(request.key);
    if (this.cache.has(key)) {
      return Promise.resolve(this.cache.get(key) as T);
    }

    const waiting = this.waitingByKey.get(key);
    if (waiting) {
      if (request.token) waiting.consumers.add(request.token);
      return this.wrapConsumer(waiting.promise, request.token ?? null) as Promise<T>;
    }

    const inFlight = this.inFlightByKey.get(key);
    if (inFlight) {
      if (request.token) inFlight.consumers.add(request.token);
      return this.wrapConsumer(inFlight.promise, request.token ?? null) as Promise<T>;
    }

    if (this.waitingInteractive.length + this.waitingBackground.length >= this.policy.MAX_REQUEST_QUEUE) {
      throw new RequestQueueLimitError(this.policy.MAX_REQUEST_QUEUE);
    }

    let resolve!: (value: unknown) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<unknown>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    const token = request.token ?? null;
    const consumers = new Set<RequestToken>();
    if (token) consumers.add(token);
    const job: WaitingJob = {
      key,
      priority: request.priority ?? "background",
      token,
      consumers,
      execute: request.execute,
      retries: Math.min(
        Math.max(0, Number.isInteger(request.retries) ? request.retries! : 0),
        this.policy.MAX_RETRIES_PER_SOURCE,
      ),
      shouldRetry: request.shouldRetry ?? ((error: unknown) => {
        return error instanceof RequestTimeoutError
          || error instanceof DOMException && error.name === "AbortError";
      }),
      retryDelayMs: request.retryDelayMs ?? (() => 0),
      cache: request.cache ?? true,
      promise,
      resolve,
      reject,
      cancelled: false,
    };
    this.waitingByKey.set(key, job);
    if (job.priority === "interactive") this.waitingInteractive.push(job);
    else this.waitingBackground.push(job);
    this.plan();
    return this.wrapConsumer(promise, token) as Promise<T>;
  }

  cancel(key: string): boolean {
    const waiting = this.waitingByKey.get(key);
    if (waiting) {
      waiting.cancelled = true;
      this.removeWaiting(waiting);
      waiting.reject(new RequestCancelledError(`Task cancelled before it started: ${key}`));
      this.waitingByKey.delete(key);
      this.plan();
      return true;
    }
    const entry = this.inFlightByKey.get(key);
    if (!entry) return false;
    entry.cancelled = true;
    entry.controller.abort();
    entry.job.reject(new RequestCancelledError(`Task cancelled: ${key}`));
    this.inFlightByKey.delete(key);
    return true;
  }

  inFlight(): number {
    return this.active;
  }

  pending(): number {
    return this.waitingInteractive.length + this.waitingBackground.length;
  }

  clearCache(): void {
    this.cache.clear();
  }

  deleteCache(key: string): void {
    this.cache.delete(String(key));
  }

  has(key: string): boolean {
    return this.cache.has(String(key));
  }

  private wrapConsumer<T>(promise: Promise<unknown>, token: RequestToken | null): Promise<T> {
    return promise.then(
      (value) => {
        if (token && !this.isTokenCurrent(token)) throw new RequestCancelledError();
        return value as T;
      },
      (error) => {
        if (token && !this.isTokenCurrent(token)) throw new RequestCancelledError();
        throw error;
      },
    );
  }

  private invalidateConsumers(tokens: Set<RequestToken>): void {
    for (const job of [...this.waitingInteractive, ...this.waitingBackground]) {
      const ownsInvalidToken = [...job.consumers].some((consumer) => tokens.has(consumer));
      if (!ownsInvalidToken) continue;
      for (const token of tokens) job.consumers.delete(token);
      if (job.consumers.size === 0) {
        job.cancelled = true;
        this.removeWaiting(job);
        job.reject(new RequestCancelledError(`Task cancelled: ${job.key}`));
        this.waitingByKey.delete(job.key);
      }
    }

    for (const [key, entry] of this.inFlightByKey) {
      for (const token of tokens) entry.consumers.delete(token);
      if (entry.consumers.size === 0 && [...tokens].some((token) => entry.job.consumers.has(token))) {
        entry.cancelled = true;
        entry.controller.abort();
        entry.job.reject(new RequestCancelledError(`Task cancelled: ${key}`));
        this.inFlightByKey.delete(key);
      }
    }
  }

  private removeWaiting(job: WaitingJob): void {
    const bucket = job.priority === "interactive" ? this.waitingInteractive : this.waitingBackground;
    const index = bucket.indexOf(job);
    if (index >= 0) bucket.splice(index, 1);
  }

  private chooseJob(): WaitingJob | null {
    if (this.waitingInteractive.length > 0) {
      if (
        this.waitingBackground.length > 0
        && this.backgroundLaunchesSinceProgress >= this.policy.MAX_BACKGROUND_AGING_LAUNCHES
      ) {
        const background = this.waitingBackground.shift()!;
        this.backgroundLaunchesSinceProgress = 0;
        return background;
      }
      const interactive = this.waitingInteractive.shift()!;
      this.backgroundLaunchesSinceProgress += 1;
      return interactive;
    }
    if (this.waitingBackground.length > 0) {
      const background = this.waitingBackground.shift()!;
      this.backgroundLaunchesSinceProgress = 0;
      return background;
    }
    return null;
  }

  private plan(): void {
    while (this.active + this.reserved < this.policy.MAX_CONCURRENCY) {
      const job = this.chooseJob();
      if (!job) break;
      if (job.cancelled) continue;
      this.reserved += 1;
      this.reservedJobs.add(job);
      const now = this.now();
      let delay = 0;
      if (this.cursor === null) {
        this.cursor = now;
      } else {
        const spread = this.jitterMs > 0 ? this.random() * this.jitterMs : 0;
        delay = Math.max(0, this.gapMs + spread - (now - this.cursor));
        this.cursor = now + delay;
      }
      if (delay === 0) {
        this.reserved -= 1;
        this.reservedJobs.delete(job);
        if (!job.cancelled) this.startJob(job);
        continue;
      }
      void this.sleep(delay).then(() => {
        this.reserved -= 1;
        this.reservedJobs.delete(job);
        if (!job.cancelled) this.startJob(job);
      });
    }
  }

  private startJob(job: WaitingJob): void {
    this.waitingByKey.delete(job.key);
    this.active += 1;
    const entry: SharedEntry = {
      controller: new AbortController(),
      promise: job.promise,
      consumers: job.consumers,
      cancelled: false,
      job,
    };
    this.inFlightByKey.set(job.key, entry);
    for (const token of job.consumers) {
      token.signal.addEventListener("abort", () => entry.controller.abort(), { once: true });
    }

    const finish = (error: unknown, value?: unknown): void => {
      this.active -= 1;
      if (this.inFlightByKey.get(job.key) === entry) this.inFlightByKey.delete(job.key);
      if (error) {
        job.reject(error);
      } else {
        if (job.cache) this.addCache(job.key, value);
        job.resolve(value);
      }
      this.plan();
    };

    const runAttempt = async (attempt: number): Promise<void> => {
      let timeoutReached = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const attemptController = new AbortController();
      const abortAttempt = () => attemptController.abort();
      entry.controller.signal.addEventListener("abort", abortAttempt, { once: true });

      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          timeoutReached = true;
          attemptController.abort();
          reject(new RequestTimeoutError());
        }, this.policy.REQUEST_TIMEOUT_MS);
      });

      try {
        const value = await Promise.race([
          Promise.resolve(job.execute(attemptController.signal)),
          timeout,
        ]);
        if (timer !== undefined) clearTimeout(timer);
        entry.controller.signal.removeEventListener("abort", abortAttempt);
        finish(null, value);
      } catch (error) {
        if (timer !== undefined) clearTimeout(timer);
        entry.controller.signal.removeEventListener("abort", abortAttempt);

        if (entry.cancelled || entry.controller.signal.aborted) {
          if (!job.cancelled) finish(new RequestCancelledError());
          return;
        }
        const retryableError = timeoutReached ? new RequestTimeoutError() : error;
        if (attempt < job.retries && job.shouldRetry(retryableError, attempt)) {
          const delay = Math.max(0, job.retryDelayMs(retryableError, attempt));
          await this.sleep(delay);
          await runAttempt(attempt + 1);
          return;
        }
        finish(retryableError);
      }
    };

    void runAttempt(0);
  }

  private addCache(key: string, value: unknown): void {
    this.cache.delete(key);
    this.cache.set(key, value);
    while (this.cache.size > this.policy.MAX_REQUEST_CACHE_ENTRIES) {
      const oldest = this.cache.keys().next().value as string | undefined;
      if (oldest === undefined) break;
      this.cache.delete(oldest);
    }
  }
}

export const requestCoordinator = new RequestCoordinator();
