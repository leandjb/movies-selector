import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterAll, afterEach, describe, expect, it } from "vitest";

const ROOT = resolve(import.meta.dirname, "../..");
const PKG = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { packageManager: string };
const PINNED_PNPM = PKG.packageManager.replace(/^pnpm@/, "");

const DEFAULT_PREVIEW_PORT = process.env.PREVIEW_PORT || "8080";
const DEFAULT_DEV_PORT = process.env.DEV_PORT || "4321";
const OVERRIDE_PREVIEW_PORT = "18081";
const OVERRIDE_DEV_PORT = "14321";
const BASE = "/movies-selector/";
/** A throwaway v3-shaped key: never a real credential. */
const THROWAWAY_KEY = "0123456789abcdef0123456789abcdef";

interface Run {
  status: number | null;
  stdout: string;
  stderr: string;
}

function docker(args: string[], { env = {} }: { env?: Record<string, string> } = {}): Run {
  const result = spawnSync("docker", args, {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, ...env },
    maxBuffer: 64 * 1024 * 1024,
  });
  return { status: result.status, stdout: (result.stdout || "").trim(), stderr: (result.stderr || "").trim() };
}

const compose = (args: string[], options?: { env?: Record<string, string> }): Run => docker(["compose", ...args], options);

function composeOrThrow(args: string[], options?: { env?: Record<string, string> }): string {
  const result = compose(args, options);
  if (result.status !== 0) throw new Error(`docker compose ${args.join(" ")} failed (${result.status}):\n${runOutput(result)}`);
  return result.stdout;
}

const lastLine = (text: string): string => text.split("\n").pop() ?? "";
const runOutput = (result: Run): string => `${result.stdout}\n${result.stderr}`.trim();

function imageName(service: string): string {
  const config = JSON.parse(composeOrThrow(["config", "--format", "json"])) as { name: string; services: Record<string, { image?: string }> };
  return config.services[service]?.image || `${config.name}-${service}`;
}

function buildImage(service: string): string {
  composeOrThrow(["build", service]);
  return imageName(service);
}

function findEnvFilesIn(image: string): string[] {
  const result = docker(["run", "--rm", "--entrypoint", "sh", image, "-c", "find / -name '.env*' -not -path '/proc/*' -not -path '/sys/*' 2>/dev/null; true"]);
  return result.stdout.split("\n").filter(Boolean);
}

async function waitForHttp(url: string, { attempts = 40, delayMs = 500 } = {}): Promise<Response> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await fetch(url);
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

async function fetchText(url: string): Promise<{ status: number; body: string }> {
  const response = await waitForHttp(url);
  return { status: response.status, body: await response.text() };
}

afterAll(() => {
  docker(["compose", "down", "-v", "--remove-orphans"]);
});

describe("Docker Compose environment", () => {
  describe("toolchain", () => {
    it("Pinned versions are reported: Node 24 and the pnpm version pinned in package.json", () => {
      // Arrange
      const nodeArgs = ["run", "--rm", "test", "node", "--version"];
      const pnpmArgs = ["run", "--rm", "test", "pnpm", "--version"];

      // Act
      const nodeVersion = composeOrThrow(nodeArgs);
      const pnpmVersion = composeOrThrow(pnpmArgs);

      // Assert
      expect(lastLine(nodeVersion)).toMatch(/^v24\./);
      expect(lastLine(pnpmVersion)).toBe(PINNED_PNPM);
    });
  });

  describe("test service", () => {
    it("Browser test service uses the pinned Playwright image without host Chromium", () => {
      // Arrange
      const config = JSON.parse(composeOrThrow(["config", "--format", "json"])) as {
        services: Record<string, { image?: string; command?: string[] }>;
      };

      // Act
      const browser = config.services["browser-test"];

      // Assert
      expect(browser?.image).toBe("mcr.microsoft.com/playwright:v1.66.0-noble");
      expect(JSON.stringify(browser?.command ?? [])).toContain("pnpm test:a11y");
    });

    it("Passing suite exits zero", () => {
      // Arrange
      composeOrThrow(["build", "test"]);
      const args = ["run", "--rm", "test"];

      // Act
      const result = compose(args);

      // Assert
      expect(result.status, runOutput(result)).toBe(0);
    });

    it("Test image retains archived OpenSpec cleanup context", () => {
      // Arrange
      composeOrThrow(["build", "test"]);
      const image = imageName("test");

      // Act
      const result = docker([
        "run",
        "--rm",
        "--entrypoint",
        "sh",
        image,
        "-c",
        "test -f /app/openspec/changes/archive/2026-12-26-remove-obsolete-tests/tasks.md",
      ]);

      // Assert
      expect(result.status).toBe(0);
    });

    it("Missing archived context fails the guard inside the test image", () => {
      // Arrange
      composeOrThrow(["build", "test"]);
      const image = imageName("test");

      // Act
      const result = docker([
        "run",
        "--rm",
        "--entrypoint",
        "sh",
        image,
        "-c",
        "rm -rf /app/openspec/changes/archive && pnpm exec vitest run --project unit tests/unit/spec-coverage.test.ts",
      ]);

      // Assert
      expect(result.status).not.toBe(0);
      expect(runOutput(result)).toContain("Archived OpenSpec cleanup context is missing");
    });

    it("Failing suite exits non-zero when the runner reports a failure", () => {
      // Arrange
      const args = ["run", "--rm", "test", "pnpm", "exec", "vitest", "run", "--project", "unit", "__no_such_test__"];

      // Act
      const result = compose(args);

      // Assert
      expect(result.status).not.toBe(0);
      expect(runOutput(result)).toContain("No test files found");
    });
  });

  describe("preview service", () => {
    afterEach(() => {
      compose(["down", "-v", "--remove-orphans"]);
    });

    it("Preview reports health: the container becomes healthy within 30 seconds", () => {
      // Arrange
      composeOrThrow(["build", "preview"]);

      // Act
      const result = compose(["up", "-d", "--wait", "--wait-timeout", "30", "preview"], { env: { PREVIEW_PORT: DEFAULT_PREVIEW_PORT } });

      // Assert
      expect(result.status).toBe(0);
    });

    it("Preview serves the page markup on the configured port under the site base", async () => {
      // Arrange
      composeOrThrow(["up", "-d", "--wait", "--wait-timeout", "30", "preview"], { env: { PREVIEW_PORT: DEFAULT_PREVIEW_PORT } });

      // Act
      const { status, body } = await fetchText(`http://127.0.0.1:${DEFAULT_PREVIEW_PORT}${BASE}`);

      // Assert
      expect(status).toBe(200);
      expect(body).toContain('id="movie-grid"');
    });

    it("Preview serves a keyless bundle even when the key is in the host environment", async () => {
      // Arrange
      composeOrThrow(["build", "preview"], { env: { PUBLIC_TMDB_API_KEY: THROWAWAY_KEY } });
      composeOrThrow(["up", "-d", "--wait", "--wait-timeout", "30", "preview"], {
        env: { PREVIEW_PORT: DEFAULT_PREVIEW_PORT, PUBLIC_TMDB_API_KEY: THROWAWAY_KEY },
      });
      const origin = `http://127.0.0.1:${DEFAULT_PREVIEW_PORT}`;
      const page = await fetchText(`${origin}${BASE}`);
      const scripts = [...page.body.matchAll(/src="([^"]+\.js)"/g)].map((m) => m[1]!);

      // Act
      const bundles = await Promise.all(scripts.map((src) => fetchText(new URL(src, `${origin}${BASE}`).href)));

      // Assert
      expect(scripts.length).toBeGreaterThan(0);
      expect(bundles.some((b) => b.body.includes(THROWAWAY_KEY))).toBe(false);
      expect(page.body).not.toContain(THROWAWAY_KEY);
    });

    it("serves the legacy details compatibility route under the site base", async () => {
      // Arrange
      composeOrThrow(["up", "-d", "--wait", "--wait-timeout", "30", "preview"], { env: { PREVIEW_PORT: DEFAULT_PREVIEW_PORT } });

      // Act
      const { status, body } = await fetchText(`http://127.0.0.1:${DEFAULT_PREVIEW_PORT}${BASE}movie/?id=tt0111161`);

      // Assert
      expect(status).toBe(200);
      expect(body).toContain('id="compatibility-board"');
    });

    it("serves on the port set through PREVIEW_PORT", async () => {
      // Arrange
      composeOrThrow(["up", "-d", "--wait", "--wait-timeout", "30", "preview"], { env: { PREVIEW_PORT: OVERRIDE_PREVIEW_PORT } });

      // Act
      const { status, body } = await fetchText(`http://127.0.0.1:${OVERRIDE_PREVIEW_PORT}${BASE}`);

      // Assert
      expect(status).toBe(200);
      expect(body).toContain('id="movie-grid"');
    });

    it("Preview runs unprivileged: the serving process is not root", () => {
      // Arrange
      composeOrThrow(["up", "-d", "--wait", "--wait-timeout", "30", "preview"], { env: { PREVIEW_PORT: DEFAULT_PREVIEW_PORT } });

      // Act
      const result = compose(["exec", "-T", "preview", "id", "-u"]);

      // Assert
      expect(result.status).toBe(0);
      expect(result.stdout).toMatch(/^\d+$/);
      expect(result.stdout).not.toBe("0");
    });
  });

  describe("dev service", () => {
    const liveFile = join(ROOT, "public", "__compose_live_edit__.txt");

    afterEach(() => {
      rmSync(liveFile, { force: true });
      compose(["down", "-v", "--remove-orphans"]);
    });

    it("Edit is visible without rebuild: the next request serves the changed file", async () => {
      // Arrange
      writeFileSync(liveFile, "first version\n");
      composeOrThrow(["up", "-d", "--wait", "--wait-timeout", "120", "dev"], { env: { DEV_PORT: DEFAULT_DEV_PORT } });
      const url = `http://127.0.0.1:${DEFAULT_DEV_PORT}${BASE}__compose_live_edit__.txt`;
      const before = await fetchText(url);

      // Act
      writeFileSync(liveFile, "second version\n");
      const after = await fetchText(url);

      // Assert
      expect(before.status).toBe(200);
      expect(before.body).toBe("first version\n");
      expect(after.status).toBe(200);
      expect(after.body).toBe("second version\n");
    });

    it("Dev serves a TMDB-enabled build: the bundled configuration holds the key from the environment", async () => {
      // Arrange
      composeOrThrow(["up", "-d", "--wait", "--wait-timeout", "120", "dev"], {
        env: { DEV_PORT: DEFAULT_DEV_PORT, PUBLIC_TMDB_API_KEY: THROWAWAY_KEY },
      });

      // Act
      const { status, body } = await fetchText(`http://127.0.0.1:${DEFAULT_DEV_PORT}${BASE}src/lib/config.ts`);

      // Assert
      expect(status).toBe(200);
      expect(body).toContain(THROWAWAY_KEY);
    });

    it("serves on the port set through DEV_PORT", async () => {
      // Arrange
      writeFileSync(liveFile, "override port\n");
      composeOrThrow(["up", "-d", "--wait", "--wait-timeout", "120", "dev"], { env: { DEV_PORT: OVERRIDE_DEV_PORT } });

      // Act
      const { status, body } = await fetchText(`http://127.0.0.1:${OVERRIDE_DEV_PORT}${BASE}__compose_live_edit__.txt`);

      // Assert
      expect(status).toBe(200);
      expect(body).toBe("override port\n");
    });
  });

  describe("isolation", () => {
    const marker = join(ROOT, "node_modules", "__marker__");

    afterEach(() => {
      rmSync(marker, { force: true });
    });

    it("Built image contains no env files: neither the test nor the preview image", () => {
      // Arrange
      const testImage = buildImage("test");
      const previewImage = buildImage("preview");

      // Act
      const testEnvFiles = findEnvFilesIn(testImage).filter((f) => !f.endsWith(".env.example"));
      const previewEnvFiles = findEnvFilesIn(previewImage);

      // Assert
      expect(testEnvFiles).toEqual([]);
      expect(previewEnvFiles).toEqual([]);
    });

    it("Build ignores host dependencies: host node_modules stay out of the build context", () => {
      // Arrange
      writeFileSync(marker, "host dependency\n");
      const testImage = buildImage("test");

      // Act
      const result = docker(["run", "--rm", "--entrypoint", "sh", testImage, "-c", "test -e node_modules/__marker__"]);

      // Assert
      expect(result.status).not.toBe(0);
      expect(result.stderr).toBe("");
    });
  });
});
