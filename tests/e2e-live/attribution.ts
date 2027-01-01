/**
 * Live smoke failure attribution. A red run must name the journey, the engine,
 * and the underlying cause (including HTTP status) from the job output alone.
 */

/** Init script that logs failed or rejected `fetch` calls into `window.__liveSmokeRequests`. */
export const FETCH_RECORDER_SOURCE = `(function () {
  var original = window.fetch;
  if (typeof original !== "function") return;
  var log = window.__liveSmokeRequests = window.__liveSmokeRequests || [];
  function describe(input, init) {
    var url = typeof input === "string" ? input : (input && (input.url || input.href)) || String(input);
    var method = (init && init.method) || (input && input.method) || "GET";
    return method + " " + url;
  }
  window.fetch = function (input, init) {
    var label = describe(input, init);
    return original.apply(this, arguments).then(function (response) {
      if (!response.ok) log.push(response.status + " " + label);
      return response;
    }, function (error) {
      log.push("network error " + label);
      throw error;
    });
  };
})();
`;

type RequestReader = () => Promise<string[]>;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export class LiveJourney {
  #readRequests: RequestReader | null = null;

  constructor(
    readonly name: string,
    readonly engine: string,
  ) {}

  /** Registers the source of failed real-service requests seen by the page. */
  watch(readRequests: RequestReader): void {
    this.#readRequests = readRequests;
  }

  /** Runs journey work; a failure is rethrown with journey, engine, cause, and failed requests. */
  async run<Result>(work: () => Promise<Result> | Result): Promise<Result> {
    try {
      return await work();
    } catch (error) {
      throw new Error(await this.#describe(error), { cause: error });
    }
  }

  async #describe(error: unknown): Promise<string> {
    let requests: string[] = [];
    try {
      requests = (await this.#readRequests?.()) ?? [];
    } catch {
      // The page may already be closed; the underlying error still names the cause.
    }
    const lines = [`Live smoke journey "${this.name}" failed in ${this.engine}: ${messageOf(error)}`];
    if (requests.length > 0) lines.push(`Failed requests: ${requests.join("; ")}`);
    return lines.join("\n");
  }
}
