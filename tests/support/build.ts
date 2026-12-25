import { execFile, spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import { join } from "node:path";
import { promisify } from "node:util";
import { ROOT } from "./files";

const run = promisify(execFile);

let buildChain: Promise<unknown> = Promise.resolve();

/**
 * Builds the site into `outDir` with the given TMDB key (empty means a keyless build).
 * Builds share Astro's dependency cache, so they are serialized within a Vitest run.
 */
export function buildSite(outDir: string, tmdbKey: string): Promise<void> {
  const next = buildChain.then(() => build(outDir, tmdbKey));
  buildChain = next.catch(() => undefined);
  return next;
}

async function build(outDir: string, tmdbKey: string): Promise<void> {
  await run("pnpm", ["exec", "astro", "build"], {
    cwd: ROOT,
    env: { ...process.env, ASTRO_OUT_DIR: outDir, PUBLIC_TMDB_API_KEY: tmdbKey, ASTRO_TELEMETRY_DISABLED: "1" },
    maxBuffer: 32 * 1024 * 1024,
  });
}

export async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
  });
}

export interface Preview {
  url: string;
  stop(): Promise<void>;
}

/**
 * Serves a built `outDir` with `astro preview` on a free port and resolves once it answers.
 * Outside a TTY Astro daemonizes the server and prints its pid, so that pid is what `stop()` signals.
 */
export async function startPreview(outDir: string): Promise<Preview> {
  const port = await freePort();
  const child: ChildProcess = spawn("pnpm", ["exec", "astro", "preview", "--ignore-lock", "--host", "127.0.0.1", "--port", String(port)], {
    cwd: ROOT,
    env: { ...process.env, ASTRO_OUT_DIR: outDir, ASTRO_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "ignore"],
    detached: true,
  });
  let output = "";
  child.stdout?.on("data", (chunk: Buffer) => (output += chunk.toString()));
  const url = `http://127.0.0.1:${port}/movies-selector/`;
  const deadline = Date.now() + 60_000;
  for (;;) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {
      /* not up yet */
    }
    if (Date.now() > deadline) throw new Error(`astro preview did not start on ${url}`);
    await new Promise((r) => setTimeout(r, 200));
  }
  const daemonPid = /pid (\d+)/.exec(output)?.[1];
  return {
    url,
    async stop() {
      for (const pid of [daemonPid ? Number(daemonPid) : undefined, child.pid]) {
        if (pid === undefined) continue;
        try {
          process.kill(pid, "SIGTERM");
        } catch {
          /* already gone */
        }
      }
    },
  };
}

export const cacheDir = (name: string): string => join(ROOT, "node_modules/.cache", name);
