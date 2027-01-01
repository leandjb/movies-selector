export type LimitErrorCode =
  | "TEXT_LIMIT"
  | "BYTE_LIMIT"
  | "ARRAY_LIMIT"
  | "VOTE_BUDGET_LIMIT"
  | "INTEGER_RANGE_LIMIT";

export class LimitError extends Error {
  readonly code: LimitErrorCode;
  readonly limit: number;
  readonly field: string;

  constructor(code: LimitErrorCode, limit: number, field: string) {
    super(`${field} exceeds the configured limit of ${limit}`);
    this.name = "LimitError";
    this.code = code;
    this.limit = limit;
    this.field = field;
  }
}

export type NamedLimit = Readonly<{ name: string; value: number }>;

export class LimitPolicy {
  readonly MAX_CARDS = 9;
  readonly MIN_VOTE_BUDGET = 1;
  readonly DEFAULT_VOTE_BUDGET = 4;
  readonly MAX_VOTE_BUDGET = 16;
  readonly MAX_VISIBLE_CARDS = 5;
  readonly MIN_VISIBLE_CARDS = 3;
  readonly MAX_CARD_WIDTH_PX = 780;
  readonly MAX_PORTRAIT_COLUMN_PX = 520;
  readonly MAX_SHELL_WIDTH_PX = 2400;
  readonly CAROUSEL_GUTTER_PX = 24;
  readonly CAROUSEL_PADDING_PX = 12;
  readonly CARD_CHROME_PX = 120;
  readonly CAROUSEL_REFLOW_DEBOUNCE_MS = 100;
  readonly MAX_SEARCH_QUERY_CHARS = 60;
  readonly MAX_SEARCH_RESULTS = 8;
  readonly MAX_GIST_PAGE_ROWS = 20;
  readonly MAX_GIST_CACHE_SUMMARIES = 100;
  readonly MAX_GIST_TEXT_BYTES = 65_536;
  readonly MAX_DIRECT_INPUT_CHARS = 2_048;
  readonly MAX_TITLE_REFS_PER_IMPORT = 100;
  readonly MAX_TMDB_RESPONSE_BYTES = 524_288;
  readonly MAX_PROVIDERS_PER_CATEGORY = 12;
  readonly MAX_COUNTRY_ROWS = 250;
  readonly MAX_COUNTRY_NAME_CHARS = 80;
  readonly MAX_PROVIDER_NAME_CHARS = 80;
  readonly MAX_TOASTS = 3;
  readonly MAX_CAST_MEMBERS = 10;
  readonly MAX_CONCURRENCY = 3;
  readonly MAX_REQUEST_QUEUE = 100;
  readonly MAX_REQUEST_CACHE_ENTRIES = 100;
  readonly MAX_BACKGROUND_AGING_LAUNCHES = 3;
  readonly REQUEST_PACING_MS = 150;
  readonly REQUEST_PACING_JITTER_MS = 250;
  readonly REQUEST_TIMEOUT_MS = 10_000;
  readonly MAX_RETRIES_PER_SOURCE = 1;
  readonly MAX_REQUESTS_PER_MOVIE = 4;
  readonly RETRY_AFTER_CAP_MS = 15_000;
  readonly REQUEST_BACKOFF_BASE_MS = 1_500;
  readonly REQUEST_BACKOFF_CAP_MS = 6_000;
  readonly REQUEST_BACKOFF_JITTER_MS = 500;
  readonly MAX_STORAGE_PAYLOAD_CHARS = 65_536;
  readonly MAX_STORED_TITLE_CHARS = 500;
  readonly MAX_STORED_POSTER_URL_CHARS = 2_048;
  readonly MAX_STORED_ID_CHARS = 64;
  readonly MAX_STORED_SEED_MARKER_CHARS = 32;
  readonly MAX_STORED_USERNAME_CHARS = 39;
  readonly MAX_VOTE_MAP_ENTRIES = 9;
  readonly MAX_LEGACY_VOTE_BUDGET = 99;

  constructor() {
    Object.freeze(this);
  }

  static findDuplicates(definitions: readonly NamedLimit[]): string[] {
    const counts = new Map<string, number>();
    for (const definition of definitions) {
      counts.set(definition.name, (counts.get(definition.name) ?? 0) + 1);
    }
    return [...counts.entries()].filter(([, count]) => count > 1).map(([name]) => name);
  }

  assertTextLength(value: string, limit: number, field: string): void {
    if (value.length > limit) throw new LimitError("TEXT_LIMIT", limit, field);
  }

  assertByteLength(value: Uint8Array | string, limit: number, field: string): void {
    const bytes = typeof value === "string" ? new TextEncoder().encode(value).byteLength : value.byteLength;
    if (bytes > limit) throw new LimitError("BYTE_LIMIT", limit, field);
  }

  assertArrayLength<T>(value: readonly T[], limit: number, field: string): void {
    if (value.length > limit) throw new LimitError("ARRAY_LIMIT", limit, field);
  }

  assertVoteBudget(value: number): void {
    if (!Number.isInteger(value) || value < this.MIN_VOTE_BUDGET || value > this.MAX_VOTE_BUDGET) {
      throw new LimitError("VOTE_BUDGET_LIMIT", this.MAX_VOTE_BUDGET, "vote_budget");
    }
  }

  assertIntegerInRange(value: number, min: number, max: number, field: string): void {
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new LimitError("INTEGER_RANGE_LIMIT", max, field);
    }
  }
}

export const limits = Object.freeze(new LimitPolicy());

export const {
  MAX_CARDS,
  MIN_VOTE_BUDGET,
  DEFAULT_VOTE_BUDGET,
  MAX_VOTE_BUDGET,
  MAX_VISIBLE_CARDS,
  MIN_VISIBLE_CARDS,
  MAX_CARD_WIDTH_PX,
  MAX_PORTRAIT_COLUMN_PX,
  MAX_SHELL_WIDTH_PX,
  CAROUSEL_GUTTER_PX,
  CAROUSEL_PADDING_PX,
  CARD_CHROME_PX,
  CAROUSEL_REFLOW_DEBOUNCE_MS,
  MAX_SEARCH_QUERY_CHARS,
  MAX_SEARCH_RESULTS,
  MAX_GIST_PAGE_ROWS,
  MAX_GIST_CACHE_SUMMARIES,
  MAX_GIST_TEXT_BYTES,
  MAX_DIRECT_INPUT_CHARS,
  MAX_TITLE_REFS_PER_IMPORT,
  MAX_TMDB_RESPONSE_BYTES,
  MAX_PROVIDERS_PER_CATEGORY,
  MAX_COUNTRY_ROWS,
  MAX_COUNTRY_NAME_CHARS,
  MAX_PROVIDER_NAME_CHARS,
  MAX_TOASTS,
  MAX_CAST_MEMBERS,
  MAX_CONCURRENCY,
  MAX_REQUEST_QUEUE,
  MAX_REQUEST_CACHE_ENTRIES,
  MAX_BACKGROUND_AGING_LAUNCHES,
  REQUEST_PACING_MS,
  REQUEST_PACING_JITTER_MS,
  REQUEST_TIMEOUT_MS,
  MAX_RETRIES_PER_SOURCE,
  MAX_REQUESTS_PER_MOVIE,
  RETRY_AFTER_CAP_MS,
  REQUEST_BACKOFF_BASE_MS,
  REQUEST_BACKOFF_CAP_MS,
  REQUEST_BACKOFF_JITTER_MS,
  MAX_STORAGE_PAYLOAD_CHARS,
  MAX_STORED_TITLE_CHARS,
  MAX_STORED_POSTER_URL_CHARS,
  MAX_STORED_ID_CHARS,
  MAX_STORED_SEED_MARKER_CHARS,
  MAX_STORED_USERNAME_CHARS,
  MAX_VOTE_MAP_ENTRIES,
  MAX_LEGACY_VOTE_BUDGET,
} = limits;

export class BoundedBodyReader {
  readonly limit: number;
  readonly field: string;

  constructor(limitOrPolicy: number | LimitPolicy = limits.MAX_TMDB_RESPONSE_BYTES, field = "response") {
    this.limit = typeof limitOrPolicy === "number" ? limitOrPolicy : limitOrPolicy.MAX_TMDB_RESPONSE_BYTES;
    this.field = field;
  }

  async readBytes(response: Response): Promise<Uint8Array> {
    const declared = response.headers.get("content-length");
    if (declared !== null) {
      const length = Number(declared);
      if (Number.isFinite(length) && length > this.limit) {
        throw new LimitError("BYTE_LIMIT", this.limit, this.field);
      }
    }

    if (!response.body) return new Uint8Array();

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;

        size += value.byteLength;
        if (size > this.limit) {
          await reader.cancel(new LimitError("BYTE_LIMIT", this.limit, this.field)).catch(() => undefined);
          throw new LimitError("BYTE_LIMIT", this.limit, this.field);
        }
        chunks.push(value);
      }
    } catch (error) {
      if (error instanceof LimitError) throw error;
      throw error;
    } finally {
      reader.releaseLock();
    }

    const result = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return result;
  }

  async readText(response: Response): Promise<string> {
    const bytes = await this.readBytes(response);
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  }

  async readJson<T = unknown>(response: Response): Promise<T> {
    const text = await this.readText(response);
    return JSON.parse(text) as T;
  }

  text(response: Response): Promise<string> {
    return this.readText(response);
  }

  json<T = unknown>(response: Response): Promise<T> {
    return this.readJson<T>(response);
  }
}

export class CancelToken {
  readonly id: number;
  readonly controller: AbortController;

  constructor(
    private readonly scope: CancelScope,
    id: number,
    controller: AbortController,
  ) {
    this.id = id;
    this.controller = controller;
  }

  get signal(): AbortSignal {
    return this.controller.signal;
  }

  isCurrent(): boolean {
    return this.scope.isCurrent(this);
  }

  abort(): void {
    this.controller.abort();
  }
}

export class CancelScope {
  private generation = 0;
  private current: CancelToken | null = null;
  readonly timeoutMs: number;

  constructor(timeoutMs: number = limits.REQUEST_TIMEOUT_MS) {
    this.timeoutMs = timeoutMs;
  }

  get signal(): AbortSignal | undefined {
    return this.current?.signal;
  }

  start(): CancelToken {
    this.cancel();
    this.generation += 1;
    const controller = new AbortController();
    const token = new CancelToken(this, this.generation, controller);
    this.current = token;
    return token;
  }

  begin(): CancelToken {
    return this.start();
  }

  cancel(): void {
    if (this.current) this.current.abort();
    this.current = null;
  }

  abort(): void {
    this.cancel();
  }

  isCurrent(token: CancelToken): boolean {
    return this.current === token && token.controller.signal.aborted === false;
  }

  async run<T>(task: (signal: AbortSignal) => Promise<T> | T, timeoutMs: number = this.timeoutMs): Promise<T> {
    const token = this.start();
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        token.abort();
        reject(new DOMException("request timed out", "AbortError"));
      }, timeoutMs);
    });

    try {
      const result = await Promise.race([Promise.resolve(task(token.signal)), timeoutPromise]);
      if (!token.isCurrent()) throw new DOMException("stale request", "AbortError");
      return result;
    } finally {
      if (timeout !== undefined) clearTimeout(timeout);
    }
  }

  execute<T>(task: (signal: AbortSignal) => Promise<T> | T, timeoutMs: number = this.timeoutMs): Promise<T> {
    return this.run(task, timeoutMs);
  }
}
