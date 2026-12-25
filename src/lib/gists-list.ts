import { GistError, isTextFile, USERNAME_RE } from "./gist";

/** Unauthenticated listing of a user's public gists, filtered to those with a text file. */

const API_BASE = "https://api.github.com/users/";

export interface GistSummary {
  id: string;
  title: string;
  date: string;
}

interface ListedGist {
  id: string;
  description?: string | null;
  updated_at?: string;
  created_at?: string;
  files?: Record<string, { filename?: string; type?: string } | null>;
}

const textFile = (g: ListedGist) => Object.values(g.files ?? {}).find(isTextFile);

export async function listUserGists(username: string, fetchImpl?: typeof fetch): Promise<GistSummary[]> {
  const user = String(username ?? "").trim();
  if (!user || !USERNAME_RE.test(user)) throw new GistError("bad-user", "Not a valid GitHub username.");
  const doFetch: typeof fetch = fetchImpl ?? ((...args) => globalThis.fetch(...args));

  let res: Response;
  try {
    res = await doFetch(`${API_BASE}${user}/gists?per_page=100`, { headers: { Accept: "application/vnd.github+json" } });
  } catch {
    throw new GistError("network", "Could not reach GitHub.");
  }
  if (res.status === 403) throw new GistError("rate-limited", "GitHub rate limit hit.");
  if (res.status === 404) throw new GistError("bad-user", "GitHub user not found.");
  if (!res.ok) throw new GistError("network", "GitHub returned an error.");

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new GistError("network", "GitHub returned invalid JSON.");
  }
  if (!Array.isArray(data) || data.length === 0) throw new GistError("no-importable-gist", "That user has no public gists.");

  const importable = (data as ListedGist[]).filter((g) => g && g.files && textFile(g));
  if (importable.length === 0) throw new GistError("no-importable-gist", "That user has no gist with a .txt file.");
  return importable.map((g) => ({
    id: g.id,
    title: g.description || textFile(g)?.filename || "gist",
    date: g.updated_at || g.created_at || "",
  }));
}
