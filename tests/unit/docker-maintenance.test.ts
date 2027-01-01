import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

const script = join(ROOT, "scripts", "docker-maintenance.mjs");
const temporaryRoots: string[] = [];

function write(root: string, path: string, content: string): void {
  const target = join(root, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function fixture(): string {
  const root = mkdtempSync(join(tmpdir(), "docker-maintenance-"));
  temporaryRoots.push(root);
  write(root, "compose.json", JSON.stringify({
    name: "sample-project",
    services: {
      app: {
        build: { context: ".", target: "runtime", args: { DEPLOYMENT: "production" } },
        image: "sample-project-app",
        volumes: ["app_data:/data"],
        networks: ["app_net"],
      },
      "e2e-legacy": {
        build: { context: ".", target: "e2e-legacy" },
        image: "sample-project-legacy",
      },
      orphan: {
        build: { context: ".", target: "orphan" },
        image: "sample-project-orphan",
        volumes: ["orphan_data:/data"],
        networks: ["orphan_net"],
      },
    },
    volumes: { app_data: {}, orphan_data: {} },
    networks: { app_net: {}, orphan_net: {} },
  }));
  write(root, "Dockerfile", [
    "FROM node:24 AS deps",
    "FROM deps AS runtime",
    "ARG DEPLOYMENT=production",
    "RUN echo ${DEPLOYMENT}",
    "FROM node:24 AS e2e-legacy",
    "ARG CHROMIUM79_REVISION=706915",
    "RUN echo ${CHROMIUM79_REVISION}",
    "FROM deps AS orphan",
    "ARG UNUSED_FLAG=true",
  ].join("\n"));
  write(root, "package.json", JSON.stringify({
    scripts: { smoke: "docker compose run --rm app" },
  }));
  write(root, "README.md", "Run `docker compose run --rm app` for the retained runtime.\n");
  write(root, ".github/workflows/ci.yml", "steps:\n  - run: docker compose run --rm app\n");
  write(root, "openspec/specs/dev-environment/spec.md", [
    "### Requirement: Compatibility matrix",
    "#### Scenario: Chromium 79 remains required",
    "- **THEN** `docker compose run --rm e2e-legacy` executes Chromium 79",
  ].join("\n"));
  write(root, "tests/compose/compose.test.ts", [
    'it("retained app", () => {',
    "  // Arrange",
    '  const command = "docker compose run --rm app";',
    "  // Act",
    "  // Assert",
    "  expect(command).toContain(\"app\");",
    "});",
  ].join("\n"));
  return root;
}

function run(root: string): ReturnType<typeof spawnSync> {
  return spawnSync(process.execPath, [
    script,
    "audit",
    "--root",
    root,
    "--compose",
    join(root, "compose.json"),
    "--output",
    join(root, "docker-inventory.json"),
  ], {
    cwd: ROOT,
    encoding: "utf8",
  });
}

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe("Docker maintenance inventory", () => {
  it("resolves active and removable project Docker consumers at every artifact boundary", () => {
    // Arrange
    const root = fixture();

    // Act
    const result = run(root);
    const report = JSON.parse(readFileSync(join(root, "docker-inventory.json"), "utf8"));
    const records = new Map(report.artifacts.map((artifact: { type: string; name: string }) => [
      `${artifact.type}:${artifact.name}`,
      artifact,
    ]));

    // Assert
    expect(result.status).toBe(0);
    for (const key of [
      "service:app",
      "stage:runtime",
      "image:sample-project-app",
      "volume:app_data",
      "network:app_net",
      "argument:DEPLOYMENT",
    ]) {
      expect(records.get(key), key).toMatchObject({ state: "retained" });
    }
    expect(records.get("service:app")).toMatchObject({
      consumers: expect.arrayContaining([
        expect.objectContaining({ source: "package-script" }),
        expect.objectContaining({ source: "readme" }),
        expect.objectContaining({ source: "workflow" }),
        expect.objectContaining({ source: "test" }),
      ]),
    });
    for (const key of [
      "service:orphan",
      "stage:orphan",
      "image:sample-project-orphan",
      "volume:orphan_data",
      "network:orphan_net",
      "argument:UNUSED_FLAG",
    ]) {
      expect(records.get(key), key).toMatchObject({ state: "removable" });
    }
    expect(report.errors).toEqual([]);
  });

  it("protects Chromium 79 through an active OpenSpec consumer", () => {
    // Arrange
    const root = fixture();

    // Act
    const result = run(root);
    const report = JSON.parse(readFileSync(join(root, "docker-inventory.json"), "utf8"));
    const legacy = report.artifacts.filter((artifact: { name: string }) =>
      artifact.name === "e2e-legacy" || artifact.name === "sample-project-legacy",
    );

    // Assert
    expect(result.status).toBe(0);
    expect(legacy).toEqual(expect.arrayContaining([
      expect.objectContaining({
        type: "service",
        name: "e2e-legacy",
        state: "protected-legacy",
        consumers: expect.arrayContaining([expect.objectContaining({ source: "openspec" })]),
      }),
      expect.objectContaining({
        type: "stage",
        name: "e2e-legacy",
        state: "protected-legacy",
      }),
    ]));
  });

  it("allows a legacy artifact to become removable after its OpenSpec consumer is superseded", () => {
    // Arrange
    const root = fixture();
    write(root, "openspec/specs/dev-environment/spec.md", [
      "### Requirement: Modern browser matrix",
      "#### Scenario: Chromium is current",
      "- **THEN** no legacy service is required",
    ].join("\n"));

    // Act
    const result = run(root);
    const report = JSON.parse(readFileSync(join(root, "docker-inventory.json"), "utf8"));
    const legacy = report.artifacts.filter((artifact: { name: string }) =>
      artifact.name === "e2e-legacy" || artifact.name === "sample-project-legacy",
    );

    // Assert
    expect(result.status).toBe(0);
    expect(legacy).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: "service", name: "e2e-legacy", state: "removable" }),
      expect.objectContaining({ type: "stage", name: "e2e-legacy", state: "removable" }),
    ]));
  });

  it("rejects project-global prune commands", () => {
    // Arrange
    const root = fixture();
    write(root, "scripts/cleanup.sh", "#!/bin/sh\ndocker system prune --all --force\n");

    // Act
    const result = run(root);
    const report = JSON.parse(readFileSync(join(root, "docker-inventory.json"), "utf8"));

    // Assert
    expect(result.status).toBe(1);
    expect(report.errors).toContainEqual(expect.stringContaining("global prune command"));
    expect(result.stderr).toContain("global prune command");
  });

  it("rejects package and documentation references to an unknown Compose service", () => {
    // Arrange
    const root = fixture();
    write(root, "README.md", "Run `docker compose run --rm removed-service` after cleanup.\n");
    write(root, "package.json", JSON.stringify({
      scripts: {
        smoke: "docker compose run --rm app",
        stale: "docker compose run --rm removed-service",
      },
    }));

    // Act
    const result = run(root);
    const report = JSON.parse(readFileSync(join(root, "docker-inventory.json"), "utf8"));

    // Assert
    expect(result.status).toBe(1);
    expect(report.errors).toContain("README.md: unsupported Compose service removed-service");
    expect(report.errors).toContain("package.json: unsupported Compose service removed-service");
  });
});
