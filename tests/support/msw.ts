import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";
import { respond, world } from "./world";

export * from "./world";

/** MSW handlers over the shared network double in `world.ts`. Per-test overrides use `server.use(...)`. */
export const handlers = [
  http.get("https://api.themoviedb.org/3/*", ({ request }) => toResponse(respond(new URL(request.url)))),
  http.get("https://v3.sg.media-imdb.com/suggestion/x/*", ({ request }) => toResponse(respond(new URL(request.url)))),
  http.get("https://api.github.com/*", ({ request }) => toResponse(respond(new URL(request.url)))),
  http.get("https://gist.githubusercontent.com/raw/*", ({ request }) => toResponse(respond(new URL(request.url)))),
];

function toResponse(r: ReturnType<typeof respond>): Response {
  if (r.json !== undefined) return HttpResponse.json(r.json as never, { status: r.status, headers: r.headers });
  return new HttpResponse(r.text ?? null, { status: r.status, headers: r.headers });
}

export const server = setupServer(...handlers);

/** Starts the network double for a test file and resets `world` before every test. */
export function installNetwork(): void {
  beforeAll(() => {
    server.events.on("request:start", ({ request }) => {
      world.requests.push(new URL(request.url));
    });
    server.listen({ onUnhandledFrame: "error" });
  });
  beforeEach(() => world.reset());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());
}

