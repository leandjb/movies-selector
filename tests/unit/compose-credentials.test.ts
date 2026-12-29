import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

const KEY = "0123456789abcdef0123456789abcdef";
const VAR = "PUBLIC_TMDB_API_KEY";

interface Service {
  environment?: Record<string, string | null> | string[];
  build?: { args?: Record<string, string | null> | string[] } | string;
}

/** Environment entries of a service as `NAME=value` strings, whichever Compose notation was used. */
function environmentOf(service: Service | undefined): string[] {
  const env = service?.environment;
  if (!env) return [];
  return Array.isArray(env) ? env : Object.entries(env).map(([k, v]) => `${k}=${v ?? ""}`);
}

function buildArgsOf(service: Service | undefined): string[] {
  const build = service?.build;
  if (!build || typeof build === "string" || !build.args) return [];
  return Array.isArray(build.args) ? build.args : Object.entries(build.args).map(([k, v]) => `${k}=${v ?? ""}`);
}

/**
 * The resolved Compose services with the key in the host environment. Uses `docker compose config` when
 * Docker is installed (no daemon needed); otherwise reads `compose.yaml` and the test checks the interpolation.
 */
function services(): { resolved: boolean; services: Record<string, Service> } {
  const run = spawnSync("docker", ["compose", "config", "--format", "json"], {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, [VAR]: KEY },
  });
  if (run.status === 0 && run.stdout) {
    return { resolved: true, services: (JSON.parse(run.stdout) as { services: Record<string, Service> }).services };
  }
  const file = parse(readFileSync(join(ROOT, "compose.yaml"), "utf8")) as { services: Record<string, Service> };
  return { resolved: false, services: file.services };
}

describe("Compose credential flow", () => {
  it("Dev reads the key from the environment", () => {
    // Arrange
    const { resolved, services: all } = services();

    // Act
    const entries = environmentOf(all.dev);

    // Assert
    if (resolved) expect(entries).toContain(`${VAR}=${KEY}`);
    else expect(entries.join("\n")).toMatch(new RegExp(`${VAR}=\\$\\{${VAR}(:-)?\\}`));
  });

  it("Preview and test stay keyless: no variable and no build argument carries the key", () => {
    // Arrange
    const { services: all } = services();

    // Act
    const carried = ["preview", "test"].flatMap((name) => [...environmentOf(all[name]), ...buildArgsOf(all[name])]);

    // Assert
    expect(all.preview).toBeDefined();
    expect(all.test).toBeDefined();
    expect(carried.filter((entry) => entry.includes("TMDB"))).toEqual([]);
    expect(JSON.stringify([all.preview, all.test])).not.toContain(KEY);
  });

  it("Only the recording end-to-end service receives the TMDB key", () => {
    // Arrange
    const { resolved, services: all } = services();
    const runners = ["e2e", "e2e-legacy", "e2e-live"];

    // Act
    const runnerEntries = runners.flatMap((name) => [...environmentOf(all[name]), ...buildArgsOf(all[name])]);
    const recording = [...environmentOf(all["e2e-record"]), ...buildArgsOf(all["e2e-record"])];

    // Assert
    expect(runners.every((name) => all[name] !== undefined)).toBe(true);
    expect(all["e2e-record"]).toBeDefined();
    expect(runnerEntries.filter((entry) => entry.includes(VAR))).toEqual([]);
    if (resolved) expect(recording).toContain(`${VAR}=${KEY}`);
    else expect(recording.join("\n")).toMatch(new RegExp(`${VAR}=\\$\\{${VAR}(:-)?\\}`));
  });

  it("Env files stay out of git and images: both ignore files exclude .env", () => {
    // Arrange
    const read = (name: string) =>
      readFileSync(join(ROOT, name), "utf8")
        .split("\n")
        .map((line) => line.trim());

    // Act
    const gitignore = read(".gitignore");
    const dockerignore = read(".dockerignore");

    // Assert
    expect(gitignore).toContain(".env");
    expect(dockerignore).toContain(".env");
    expect(gitignore).toContain("!.env.example");
  });
});
