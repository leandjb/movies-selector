import { GistError, isTextFile, USERNAME_RE } from "./gist";
import { BoundedBodyReader, LimitError, limits } from "./limits";
import { RequestCoordinator } from "./request-coordinator";

/** Unauthenticated listing of a user's public gists, filtered to those with a text file. */

const API_BASE = "https://api.github.com/users/";

export interface GistSummary {
  id: string;
  title: string;
  date: string;
}

export function paginateGistSummaries(summaries: readonly GistSummary[], page: number): GistSummary[] {
  const start = Math.max(0, Math.floor(page)) * limits.MAX_GIST_PAGE_ROWS;
  return summaries.slice(start, start + limits.MAX_GIST_PAGE_ROWS);
}

interface ListedGist {
  id: string;
  description?: string | null;
  updated_at?: string;
  created_at?: string;
  files?: Record<string, { filename?: string; type?: string } | null>;
}

const textFile = (g: ListedGist) => Object.values(g.files ?? {}).find(isTextFile);

export async function listUserGists(
  username: string,
  fetchImpl?: typeof fetch,
  coordinator?: RequestCoordinator,
): Promise<GistSummary[]> {
  const user = String(username ?? "").trim();
  if (!user || !USERNAME_RE.test(user)) throw new GistError("bad-user", "Not a valid GitHub username.");
  const requestCoordinator = coordinator ?? new RequestCoordinator({
    fetch: fetchImpl,
    gapMs: 0,
    jitterMs: 0,
  });

  let res: Response;
  try {
    res = await requestCoordinator.submit<Response>({
      key: `gist-user:${user}:${limits.MAX_GIST_CACHE_SUMMARIES}`,
      priority: "interactive",
      retries: 1,
      shouldRetry: () => true,
      execute: (signal) => requestCoordinator.fetch(
        `${API_BASE}${user}/gists?per_page=${limits.MAX_GIST_CACHE_SUMMARIES}`,
        { headers: { Accept: "application/vnd.github+json" }, signal },
      ),
    });
  } catch {
    throw new GistError("network", "Could not reach GitHub.");
  }
  if (res.status === 403) throw new GistError("rate-limited", "GitHub rate limit hit.");
  if (res.status === 404) throw new GistError("bad-user", "GitHub user not found.");
  if (!res.ok) throw new GistError("network", "GitHub returned an error.");

  let data: unknown;
  try {
    data = await new BoundedBodyReader(limits.MAX_GIST_TEXT_BYTES, "gist_list").readJson(res);
  } catch (error) {
    if (error instanceof LimitError) throw error;
    throw new GistError("network", "GitHub returned invalid JSON.");
  }
  if (!Array.isArray(data) || data.length === 0) throw new GistError("no-importable-gist", "That user has no public gists.");

  const importable = (data as ListedGist[]).filter((g) => g && g.files && textFile(g));
  if (importable.length === 0) throw new GistError("no-importable-gist", "That user has no gist with a .txt file.");
  return importable
    .map((g) => ({
      id: g.id,
      title: g.description || textFile(g)?.filename || "gist",
      date: g.updated_at || g.created_at || "",
    }))
    .slice(0, limits.MAX_GIST_CACHE_SUMMARIES);
}
