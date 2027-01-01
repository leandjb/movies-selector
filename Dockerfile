# syntax=docker/dockerfile:1

# Toolchain: Node 24 plus the pnpm version pinned by package.json "packageManager".
FROM node:24.21.0-bookworm-slim AS toolchain
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    SHORTLIST_CONTAINER=1
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl openssl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
COPY scripts/toolchain.env scripts/bootstrap-toolchain.sh ./scripts/
RUN chmod 755 scripts/bootstrap-toolchain.sh \
    && scripts/bootstrap-toolchain.sh

# Dependencies: installed inside the image from the frozen lockfile. The dev service
# runs the Astro dev server from this stage with the working tree bind-mounted over /app.
FROM toolchain AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Test: unit and integration suites in the Node toolchain; Chromium suites use the pinned browser service.
FROM deps AS test
ENV CI=true
COPY . .
CMD ["sh", "-c", "pnpm test:unit && pnpm test:integration"]

# Browser tests: the pinned Playwright image with the same package-manager bootstrap.
FROM mcr.microsoft.com/playwright:v1.66.0-noble AS browser-toolchain
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    SHORTLIST_CONTAINER=1
USER root
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl openssl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
COPY scripts/toolchain.env scripts/bootstrap-toolchain.sh ./scripts/
RUN chmod 755 scripts/bootstrap-toolchain.sh \
    && scripts/bootstrap-toolchain.sh

# Legacy end-to-end engine: Chromium 79 from the revision bundled by puppeteer-core 2.0.0.
FROM mcr.microsoft.com/playwright:v1.66.0-noble AS e2e-legacy
ARG CHROMIUM79_REVISION=706915
ARG CHROMIUM79_SHA256=647c9f1a9be953a7bdbcb59ec52fece3ef192945a674443114572e98b56b7e59
ENV CHROMIUM79_PATH=/opt/chromium79/chrome \
    SHORTLIST_CONTAINER=1
USER root
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl openssl unzip libxss1 libpangocairo-1.0-0 libgtk-3-0 \
    && rm -rf /var/lib/apt/lists/*
RUN curl -fL "https://commondatastorage.googleapis.com/chromium-browser-snapshots/Linux_x64/${CHROMIUM79_REVISION}/chrome-linux.zip" -o /tmp/chromium79.zip \
    && printf '%s  /tmp/chromium79.zip\n' "${CHROMIUM79_SHA256}" | sha256sum -c - \
    && unzip -q /tmp/chromium79.zip -d /tmp/chromium79 \
    && mkdir -p /opt/chromium79 \
    && cp -a /tmp/chromium79/chrome-linux/. /opt/chromium79/ \
    && ! ldd /opt/chromium79/chrome | grep -q 'not found' \
    && rm -rf /tmp/chromium79 /tmp/chromium79.zip
WORKDIR /app
COPY package.json ./
COPY scripts/toolchain.env scripts/bootstrap-toolchain.sh ./scripts/
RUN chmod 755 scripts/bootstrap-toolchain.sh \
    && scripts/bootstrap-toolchain.sh
RUN printf '%s\n' \
    '#!/bin/sh' \
    'case " $* " in' \
    '  *" --version "*)' \
    '    "$1" --version 2>&1' \
    '    exit $?' \
    '    ;;' \
    'esac' \
    'exec "$@"' \
    > /usr/local/bin/e2e-entrypoint \
    && chmod 755 /usr/local/bin/e2e-entrypoint
ENTRYPOINT ["/usr/local/bin/e2e-entrypoint"]

# Build: the static site, built WITHOUT a TMDB key so no secret can end up in an image.
# The site therefore runs in keyless (IMDb-only) mode; use the dev service with a local .env for TMDB.
FROM deps AS build
COPY . .
RUN pnpm build

# Runtime: unprivileged static web server (uid 101) on port 8080, serving the site under /movies-selector/.
FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime
ENV SHORTLIST_CONTAINER=1
COPY --from=build /app/dist /usr/share/nginx/html/movies-selector
EXPOSE 8080
HEALTHCHECK --interval=5s --timeout=3s --retries=6 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/movies-selector/ || exit 1
