import { describe, expect, it, vi } from "vitest";
import { classifyGistRef, fetchGistText, GistError, parseGistRef } from "../../src/lib/gist";
import { LimitError } from "../../src/lib/limits";

const ID = "0123456789abcdef0123456789abcdef";
const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), { status: 200, ...init });
const gist = (files: Record<string, unknown>) => ({ files });

async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
    return "no error";
  } catch (e) {
    return e instanceof GistError ? e.code : `unexpected: ${String(e)}`;
  }
}

describe("gist reference parsing", () => {
  it("Bare gist ID is accepted and lowercased", () => {
    // Arrange
    const input = `  ${ID.toUpperCase()}  `;

    // Act
    const id = parseGistRef(input);

    // Assert
    expect(id).toBe(ID);
  });

  it("Gist URL imports its links: extracts the id from gist URLs with or without a user", () => {
    // Arrange
    const urls = [
      `https://gist.github.com/octocat/${ID}`,
      `https://gist.github.com/${ID}`,
      `https://gist.github.com/octocat/${ID}/`,
      `https://gist.github.com/octocat/${ID}?file=movies.txt#file-movies-txt`,
      `https://gist.githubusercontent.com/octocat/${ID}/raw/movies.txt`,
    ];

    // Act
    const ids = urls.map(parseGistRef);

    // Assert
    expect(ids).toEqual(Array(5).fill(ID));
  });

  it("rejects text that is neither an id nor a gist URL", () => {
    // Arrange
    const inputs = ["", "   ", "octocat", "https://example.com/abc", `https://gist.github.com/x/${ID}0`, "123"];

    // Act
    const ids = inputs.map(parseGistRef);

    // Assert
    expect(ids).toEqual(Array(6).fill(null));
  });

  it("rejects a Gist URL whose id has 33 hexadecimal characters", () => {
    // Arrange
    const input = "https://gist.github.com/leandjb/f14aba6d67faf726ac12a5936ccd14a30";

    // Act
    const id = parseGistRef(input);

    // Assert
    expect(id).toBeNull();
  });

  it("classifies input as url, id, username, empty, or invalid", () => {
    // Arrange
    const inputs = [`https://gist.github.com/u/${ID}`, ID, "octocat", "", "has space", "-".repeat(40)];

    // Act
    const kinds = inputs.map(classifyGistRef);

    // Assert
    expect(kinds).toEqual(["url", "id", "username", "empty", "invalid", "invalid"]);
  });
});

describe("gist fetching", () => {
  it("rejects oversized inline and truncated gist text before parsing", async () => {
    // Arrange
    const fetchImpl = vi.fn(async () =>
      json(gist({ "movies.txt": { filename: "movies.txt", type: "text/plain", content: "x".repeat(65_537) } })),
    );

    // Act
    const result = fetchGistText(ID, fetchImpl as unknown as typeof fetch).then(
      () => "accepted",
      (error: unknown) => error,
    );

    // Assert
    expect(await result).toBeInstanceOf(LimitError);
  });

  it("returns the first text file's name and content", async () => {
    // Arrange
    const fetchImpl = vi.fn(async () =>
      json(gist({ "readme.md": { filename: "readme.md", type: "text/markdown", content: "no" }, "movies.txt": { filename: "movies.txt", type: "text/plain", content: "imdb.com/title/tt0000001" } })),
    );

    // Act
    const file = await fetchGistText(ID, fetchImpl as unknown as typeof fetch);

    // Assert
    expect(file).toEqual({ name: "movies.txt", content: "imdb.com/title/tt0000001" });
    expect(fetchImpl).toHaveBeenCalledWith(`https://api.github.com/gists/${ID}`, expect.objectContaining({ headers: { Accept: "application/vnd.github+json" } }));
  });

  it("reads a truncated file from its raw URL", async () => {
    // Arrange
    const fetchImpl = vi.fn(async (url: string) =>
      url.includes("raw.example")
        ? new Response("full content")
        : json(gist({ "m.txt": { filename: "m.txt", type: "text/plain", truncated: true, raw_url: "https://raw.example/m.txt", content: "tru" } })),
    );

    // Act
    const file = await fetchGistText(ID, fetchImpl as unknown as typeof fetch);

    // Assert
    expect(file.content).toBe("full content");
  });

  it("reports a failed raw fallback as a network error", async () => {
    // Arrange
    const make = (raw: () => Promise<Response>) =>
      (async (url: string) => (url.includes("raw.example") ? raw() : json(gist({ "m.txt": { filename: "m.txt", truncated: true, raw_url: "https://raw.example/m.txt" } })))) as unknown as typeof fetch;

    // Act
    const codes = await Promise.all([
      codeOf(fetchGistText(ID, make(async () => new Response("", { status: 500 })))),
      codeOf(fetchGistText(ID, make(async () => Promise.reject(new TypeError("down"))))),
      codeOf(fetchGistText(ID, make(async () => ({ ok: true, text: () => Promise.reject(new Error("x")) }) as unknown as Response))),
    ]);

    // Assert
    expect(codes).toEqual(["network", "network", "network"]);
  });

  it("Gist without a readable text file reports no-text-file", async () => {
    // Arrange
    const noTxt = async () => json(gist({ "a.md": { filename: "a.md", type: "text/markdown", content: "x" } }));
    const noContent = async () => json(gist({ "a.txt": { filename: "a.txt", type: "text/plain" } }));
    const noFiles = async () => json({});

    // Act
    const codes = await Promise.all([noTxt, noContent, noFiles].map((f) => codeOf(fetchGistText(ID, f as unknown as typeof fetch))));

    // Assert
    expect(codes).toEqual(["no-text-file", "no-text-file", "no-text-file"]);
  });

  it("Fetch failure is reported with a specific code", async () => {
    // Arrange
    const cases: Array<[string, () => Promise<Response>]> = [
      ["network", async () => Promise.reject(new TypeError("offline"))],
      ["rate-limited", async () => new Response("", { status: 403 })],
      ["not-found", async () => new Response("", { status: 404 })],
      ["network", async () => new Response("not json", { status: 200 })],
    ];

    // Act
    const codes = await Promise.all(cases.map(([, f]) => codeOf(fetchGistText(ID, f as unknown as typeof fetch))));

    // Assert
    expect(codes).toEqual(cases.map(([code]) => code));
  });

  it("rejects a malformed reference before any request", async () => {
    // Arrange
    const fetchImpl = vi.fn();

    // Act
    const code = await codeOf(fetchGistText("not a gist", fetchImpl as unknown as typeof fetch));

    // Assert
    expect(code).toBe("bad-ref");
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
