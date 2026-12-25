# syntax=docker/dockerfile:1

# Toolchain: Node 24 plus the pnpm version pinned by package.json "packageManager".
FROM node:24-bookworm-slim AS toolchain
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
RUN corepack enable && corepack prepare --activate

# Dependencies: installed inside the image from the frozen lockfile. The dev service
# runs the Astro dev server from this stage with the working tree bind-mounted over /app.
FROM toolchain AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Test: the exact tree CI tests (unit, integration, and accessibility with Chromium); exits with the suite status.
FROM deps AS test
ENV CI=true
RUN pnpm exec playwright install --with-deps chromium
COPY . .
CMD ["pnpm", "test"]

# Build: the static site, built WITHOUT a TMDB key so no secret can end up in an image.
# The site therefore runs in keyless (IMDb-only) mode; use the dev service with a local .env for TMDB.
FROM deps AS build
COPY . .
RUN pnpm build

# Runtime: unprivileged static web server (uid 101) on port 8080, serving the site under /movies-selector/.
FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html/movies-selector
EXPOSE 8080
HEALTHCHECK --interval=5s --timeout=3s --retries=6 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/movies-selector/ || exit 1
