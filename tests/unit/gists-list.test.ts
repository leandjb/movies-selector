import { describe, expect, it, vi } from "vitest";
import { GistError } from "../../src/lib/gist";
import { listUserGists, paginateGistSummaries } from "../../src/lib/gists-list";

const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), { status: 200, ...init });
const asFetch = (fn: (url: string) => Promise<Response>) => fn as unknown as typeof fetch;

async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
    return "no error";
  } catch (e) {
    return e instanceof GistError ? e.code : `unexpected: ${String(e)}`;
  }
}

describe("listing a user's gists", () => {
  it("caches no more than 100 summaries and paginates 20 rows", async () => {
    // Arrange
    const data = Array.from({ length: 101 }, (_, i) => ({
      id: `g${i}`,
      description: `Gist ${i}`,
      files: { "movies.txt": { filename: "movies.txt", type: "text/plain" } },
    }));
    const fetchImpl = vi.fn(async () => json(data));

    // Act
    const gists = await listUserGists("octocat", fetchImpl as unknown as typeof fetch);
    const page = paginateGistSummaries(gists, 0);

    // Assert
    expect(gists).toHaveLength(100);
    expect(page).toHaveLength(20);
  });

  it("Picklist shows importable gists only, mapped to id, title, and date", async () => {
    // Arrange
    const data = [
      { id: "g1", description: "Friday picks", updated_at: "2026-01-02T00:00:00Z", files: { "movies.txt": { filename: "movies.txt", type: "text/plain" } } },
      { id: "g2", description: "code", files: { "a.js": { filename: "a.js", type: "application/javascript" } } },
      { id: "g3", description: "", created_at: "2026-01-01T00:00:00Z", files: { "list.TXT": { filename: "list.TXT", type: "text/plain" } } },
      { id: "g4", description: "no files" },
    ];
    const fetchImpl = vi.fn(async () => json(data));

    // Act
    const gists = await listUserGists("octocat", fetchImpl as unknown as typeof fetch);

    // Assert
    expect(gists).toEqual([
      { id: "g1", title: "Friday picks", date: "2026-01-02T00:00:00Z" },
      { id: "g3", title: "list.TXT", date: "2026-01-01T00:00:00Z" },
    ]);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.github.com/users/octocat/gists?per_page=100",
      expect.objectContaining({ headers: { Accept: "application/vnd.github+json" } }),
    );
  });

  it("Unknown username is reported as bad-user for a 404 or an invalid name", async () => {
    // Arrange
    const notFound = asFetch(async () => new Response("", { status: 404 }));
    const neverCalled = vi.fn();

    // Act
    const codes = await Promise.all([
      codeOf(listUserGists("ghost", notFound)),
      codeOf(listUserGists("bad name!", neverCalled as unknown as typeof fetch)),
      codeOf(listUserGists("", neverCalled as unknown as typeof fetch)),
    ]);

    // Assert
    expect(codes).toEqual(["bad-user", "bad-user", "bad-user"]);
    expect(neverCalled).not.toHaveBeenCalled();
  });

  it("No importable gists is reported when the list is empty or has no text file", async () => {
    // Arrange
    const empty = asFetch(async () => json([]));
    const noText = asFetch(async () => json([{ id: "g", files: { "a.js": { filename: "a.js", type: "text/javascript" } } }]));

    // Act
    const codes = await Promise.all([codeOf(listUserGists("octocat", empty)), codeOf(listUserGists("octocat", noText))]);

    // Assert
    expect(codes).toEqual(["no-importable-gist", "no-importable-gist"]);
  });

  it("Discovery request failure is reported with a specific code", async () => {
    // Arrange
    const cases: Array<[string, (url: string) => Promise<Response>]> = [
      ["network", async () => Promise.reject(new TypeError("offline"))],
      ["rate-limited", async () => new Response("", { status: 403 })],
      ["network", async () => new Response("", { status: 500 })],
      ["network", async () => new Response("<html>", { status: 200 })],
    ];

    // Act
    const codes = await Promise.all(cases.map(([, f]) => codeOf(listUserGists("octocat", asFetch(f)))));

    // Assert
    expect(codes).toEqual(cases.map(([c]) => c));
  });
});
