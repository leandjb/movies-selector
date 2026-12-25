# Design

## Context

The site is static today: `index.html`, `styles.css`, `favicon.svg`, and `src/*.js`, with no build step. Tests run under Jest in ESM mode (`pnpm test`). CI runs one job inside `node:24-bookworm-slim` (`.github/workflows/tests.yml`), which has no Docker daemon. `package.json` pins `pnpm@12.30.1` through `packageManager` and `devEngines`. `pnpm-workspace.yaml` allows build scripts for `@fission-ai/openspec`, `@parcel/watcher`, `puppeteer`, and `unrs-resolver`. Docker Engine 26 and Compose v2.26 are available locally. The next change (Astro + Vitest migration) adds a build step and browser tests and will retarget these same services.

## Goals / Non-Goals

**Goals:**
- Reproducible `dev`, `test`, and `preview` services with stable names and ports that survive the Astro migration.
- An automated smoke suite proving every `dev-environment` scenario, run in CI.

**Non-Goals:**
- Production hosting in containers. GitHub Pages stays the only deployment target.
- Hot module reloading. That arrives with the Astro dev server in the migration change.
- Browser or accessibility test services. The migration change adds them.

## Decisions

### D1: One multi-stage Dockerfile
```
 node:24-bookworm-slim
   |
 [toolchain]  corepack enable; corepack prepare from packageManager
   |
 [deps]       COPY package.json pnpm-lock.yaml pnpm-workspace.yaml
   |          pnpm install --frozen-lockfile
   |
 [test]       COPY source; CMD ["pnpm", "test"]
   |
 [site]       static artifacts selected for serving
   |          (today: index.html styles.css favicon.svg src/)
   v
 nginxinc/nginx-unprivileged:stable-alpine
 [runtime]    COPY --from=site; listens on 8080; uid 101; HEALTHCHECK wget /
```
The `site` stage isolates "what gets served", so the migration only swaps that stage to `pnpm build` and `COPY dist/`. *Alternative*: separate Dockerfiles per service. Rejected because the toolchain stages would be duplicated.

### D2: Service contracts
| Service | Image target | Mounts | Port (host:container) | Purpose |
|---|---|---|---|---|
| `dev` | `nginx-unprivileged` (stock) | working tree `:ro` | `${DEV_PORT:-4321}:8080` | serve edits live |
| `test` | `test` | none | none | `pnpm test`, exits with suite status |
| `preview` | `runtime` | none | `${PREVIEW_PORT:-8080}:8080` | immutable production-like site |

`dev` uses port 4321 now so the Astro dev server can take it over without changing documentation. `test` has no bind mount: the image contains exactly what CI tests, which keeps runs reproducible. `preview` declares a `healthcheck` (`wget -q -O /dev/null http://127.0.0.1:8080/`, interval 5s, retries 6).

### D3: Smoke suite is a separate Jest project gated out of `pnpm test`
`tests/compose/compose.smoke.test.js` shells out with `execFileSync("docker", [...])` and uses a 10-minute Jest timeout. `package.json` adds `"testPathIgnorePatterns": ["/node_modules/", "/tests/compose/"]` to the default Jest config, plus a `test:compose` script that runs only `tests/compose`. Each spec scenario becomes one AAA test:
- versions: `docker compose run --rm test node --version` / `pnpm --version`, compared with `package.json`;
- exit status: `docker compose run --rm test` is expected to exit 0; `docker compose run --rm test pnpm exec jest --testPathPattern __no_such_test__` is expected to exit non-zero, which proves the runner's status propagates;
- preview: `docker compose up -d --wait preview`, then `fetch("http://127.0.0.1:" + port)` is expected to return 200 with `id="movie-grid"`; `docker compose exec preview id -u` is expected to be non-zero;
- dev: write a temporary file into the working tree, GET it through `dev`, rewrite it, GET it again and expect the new content, then delete it;
- secrets: `docker run --rm --entrypoint sh <image> -c "find / -name '.env*' -not -path '/proc/*'"` is expected to print nothing for the `test` and `preview` images;
- build context: a temporary `node_modules/__marker__` file is expected to be absent inside the `test` image.
`afterAll` runs `docker compose down -v --remove-orphans`.
*Alternative*: a shell script. Rejected because Jest gives AAA structure, named failures, and the same runner the migration ports to Vitest.

### D4: CI job
A new `compose` job on `ubuntu-latest` (Docker preinstalled) uses `actions/setup-node` (Node 24) and corepack, then runs `pnpm install --frozen-lockfile` and `pnpm test:compose`. The host Node is used only by the smoke harness; the services themselves still need only Docker. The existing `test` job stays unchanged.

### D5: `.dockerignore`
Excludes `node_modules`, `.git`, `.agents`, `.claude`, `.opencode`, `.codex`, `.env`, `.env.*`, `coverage`, `dist`, and `openspec/changes/archive`, and keeps `!.env.example`.

## Risks / Trade-offs

- [The impeccable detector downloads its binary on first use, which needs network inside the container] → `pnpm exec impeccable detect` is not part of the `test` service in this change; it stays a host or CI command.
- [pnpm 12 via corepack fails to prepare inside slim images without CA certificates] → The toolchain stage installs `ca-certificates` before `corepack prepare`.
- [The smoke suite is slow because it builds images] → It is excluded from `pnpm test` and runs as its own CI job in parallel with the unit job.
- [Bind-mount permission mismatch for the `dev` service on Linux hosts] → The mount is read-only and nginx only needs read access; world-readable files suffice.
