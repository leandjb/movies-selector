/**
 * GitHub gist fetching for the board importer (no DOM).
 *
 * Gists are CORS-open on api.github.com, so one keyless GET returns the gist JSON with file contents
 * inline (a truncated file falls back to its `raw_url`).
 */

import { BoundedBodyReader, LimitError, limits } from "./limits";
import { RequestCoordinator } from "./request-coordinator";

export type GistErrorCode = "bad-ref" | "bad-user" | "network" | "not-found" | "rate-limited" | "no-text-file" | "no-importable-gist";

export class GistError extends Error {
  constructor(
    readonly code: GistErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "GistError";
  }
}

const API_BASE = "https://api.github.com/gists/";
const BARE_ID_RE = /^[0-9a-f]{32}$/i;
const URL_ID_RE = /gist\.github(?:usercontent)?\.com\/(?:[^/\s]+\/)?([0-9a-f]{32})(?:[/?#]|$)/i;
export const USERNAME_RE = /^[a-zA-Z0-9-]{1,39}$/;

export type GistRefKind = "empty" | "url" | "id" | "username" | "invalid";

/** A bare 32-hex id or a gist URL (user optional) to the lowercase id, else `null`. */
export function parseGistRef(text: unknown): string | null {
  const s = String(text ?? "").trim();
  if (!s) return null;
  if (BARE_ID_RE.test(s)) return s.toLowerCase();
  const m = URL_ID_RE.exec(s);
  return m ? m[1]!.toLowerCase() : null;
}

export function classifyGistRef(text: unknown): GistRefKind {
  const s = String(text ?? "").trim();
  if (!s) return "empty";
  if (URL_ID_RE.test(s)) return "url";
  if (BARE_ID_RE.test(s)) return "id";
  if (USERNAME_RE.test(s)) return "username";
  return "invalid";
}

interface GistFile {
  filename?: string;
  type?: string;
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

export const isTextFile = (f: GistFile | null | undefined): boolean =>
  f != null && (f.type === "text/plain" || /\.txt$/i.test(String(f.filename ?? "")));

async function readFile(
  file: GistFile,
  coordinator: RequestCoordinator,
): Promise<{ name: string; content: string }> {
  const name = file.filename ?? "gist.txt";
  if (file.truncated && file.raw_url) {
    let raw: Response;
    const rawUrl = file.raw_url;
    try {
      raw = await coordinator.submit<Response>({
        key: `gist-file:${rawUrl}`,
        priority: "interactive",
        retries: 1,
        shouldRetry: () => true,
        execute: (signal) => coordinator.fetch(rawUrl, { signal }),
      });
    } catch {
      throw new GistError("network", "Could not load the truncated gist file.");
    }
    if (!raw || !raw.ok) throw new GistError("network", "Could not load the truncated gist file.");
    try {
      const content = await new BoundedBodyReader(limits.MAX_GIST_TEXT_BYTES, "gist_text").readText(raw);
      return { name, content };
    } catch (error) {
      if (error instanceof LimitError) throw error;
      throw new GistError("network", "Could not read the truncated gist file.");
    }
  }
  if (typeof file.content !== "string") throw new GistError("no-text-file", "The gist's text file has no content.");
  if (new TextEncoder().encode(file.content).byteLength > limits.MAX_GIST_TEXT_BYTES) {
    throw new LimitError("BYTE_LIMIT", limits.MAX_GIST_TEXT_BYTES, "gist_text");
  }
  return { name, content: file.content };
}

/** The gist's first text file as `{ name, content }`; throws a coded `GistError`. */
export async function fetchGistText(
  ref: string,
  fetchImpl?: typeof fetch,
  coordinator?: RequestCoordinator,
): Promise<{ name: string; content: string }> {
  const id = parseGistRef(ref);
  if (!id) throw new GistError("bad-ref", "Not a gist URL or id.");
  const requestCoordinator = coordinator ?? new RequestCoordinator({
    fetch: fetchImpl,
    gapMs: 0,
    jitterMs: 0,
  });

  let res: Response;
  try {
    res = await requestCoordinator.submit<Response>({
      key: `gist:${id}`,
      priority: "interactive",
      retries: 1,
      shouldRetry: () => true,
      execute: (signal) => requestCoordinator.fetch(API_BASE + id, {
        headers: { Accept: "application/vnd.github+json" },
        signal,
      }),
    });
  } catch {
    throw new GistError("network", "Could not reach GitHub.");
  }
  if (res.status === 403) throw new GistError("rate-limited", "GitHub rate limit hit.");
  if (!res.ok) throw new GistError("not-found", "Gist not found.");

  let data: { files?: Record<string, GistFile> } | null;
  try {
    data = await new BoundedBodyReader(limits.MAX_GIST_TEXT_BYTES, "gist_json").readJson<{ files?: Record<string, GistFile> }>(res);
  } catch (error) {
    if (error instanceof LimitError) throw error;
    throw new GistError("network", "GitHub returned invalid JSON.");
  }
  const file = Object.values(data?.files ?? {}).find(isTextFile);
  if (!file) throw new GistError("no-text-file", "The gist has no .txt file.");
  return readFile(file, requestCoordinator);
}
