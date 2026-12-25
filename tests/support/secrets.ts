import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { ROOT, walk } from "./files";

export interface RepoFile {
  path: string;
  content: string;
}

const KEY_ASSIGNMENT = /^\s*(?:export\s+)?(?:-\s*)?(?:PUBLIC_)?TMDB_API_KEY\s*[=:]\s*(.*)$/;

/** Values that carry no secret: empty, or a reference resolved at run time (`${…}`, `${{ secrets.X }}`, `$VAR`). */
const isReference = (value: string): boolean => {
  const v = value.replace(/\s+#.*$/, "").trim().replace(/^["']|["']$/g, "");
  return v === "" || v.startsWith("$");
};

/** Files that must not carry a TMDB key: any `.env*` file except `.env.example`, and any line that assigns a literal key. */
export function findSecrets(files: RepoFile[]): string[] {
  const problems: string[] = [];
  for (const file of files) {
    const name = basename(file.path);
    if (/^\.env(\..+)?$/.test(name) && name !== ".env.example") problems.push(`${file.path}: tracked env file`);
    file.content.split("\n").forEach((line, i) => {
      const value = KEY_ASSIGNMENT.exec(line)?.[1];
      if (value !== undefined && !isReference(value)) problems.push(`${file.path}:${i + 1}: assigns a TMDB key`);
    });
  }
  return problems;
}

const readAll = (paths: string[]): RepoFile[] =>
  paths.flatMap((path) => {
    try {
      const content = readFileSync(join(ROOT, path));
      return content.includes(0) ? [] : [{ path, content: content.toString("utf8") }];
    } catch {
      return [];
    }
  });

/**
 * Tracked files plus untracked files git would not ignore, i.e. everything a commit could include.
 * Without git or a repository (the Compose test image), every file outside build output and local env files
 * is scanned instead.
 */
export function repoFiles(): RepoFile[] {
  try {
    const listed = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return readAll(listed.split("\0").filter(Boolean));
  } catch {
    // .gitignore keeps local env files out of the repository, so a local `.env` is not a tracked one.
    const walked = walk(ROOT, (name) => !(/^\.env(\..+)?$/.test(name) && name !== ".env.example"));
    return readAll(walked.map((file) => file.slice(ROOT.length + 1)));
  }
}
