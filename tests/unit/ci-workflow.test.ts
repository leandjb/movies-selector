import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

interface Job {
  if?: string;
  needs?: string | string[];
  "runs-on"?: string;
  container?: string;
  permissions?: Record<string, string>;
  concurrency?: { group: string; "cancel-in-progress": boolean };
  strategy?: { matrix: Record<string, unknown> };
  env?: Record<string, string>;
  steps?: Array<{ uses?: string; run?: string; env?: Record<string, string>; with?: Record<string, string> }>;
}
interface Workflow {
  on: Record<string, unknown>;
  jobs: Record<string, Job>;
}

const workflow = parse(readFileSync(join(ROOT, ".github/workflows/ci.yml"), "utf8")) as Workflow;
const livePath = join(ROOT, ".github/workflows/live-smoke.yml");
const liveWorkflow = existsSync(livePath)
  ? parse(readFileSync(livePath, "utf8")) as Workflow
  : null;
const jobs = workflow.jobs;
const needsOf = (job: Job): string[] => (Array.isArray(job.needs) ? job.needs : job.needs ? [job.needs] : []);
const stepsText = (job: Job): string => (job.steps ?? []).map((s) => `${s.uses ?? ""}\n${s.run ?? ""}`).join("\n");
const MAIN_ONLY = /github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'/;
/** Jobs that test the code: everything that is neither the build nor the deploy. */
const testJobs = Object.keys(jobs).filter((name) => name !== "build" && name !== "deploy");

describe("CI workflow", () => {
  it("runs on every push and pull request", () => {
    // Arrange
    const triggers = Object.keys(workflow.on);

    // Act
    const testsAreUnconditional = testJobs.every((name) => jobs[name]!.if === undefined);

    // Assert
    expect(triggers).toEqual(expect.arrayContaining(["push", "pull_request"]));
    expect(testsAreUnconditional).toBe(true);
  });

  it("Green push deploys: the deploy job needs every test job and the build, and runs only on main", () => {
    // Arrange
    const deploy = jobs.deploy!;

    // Act
    const needs = needsOf(deploy);

    // Assert
    expect(testJobs.length).toBeGreaterThanOrEqual(4);
    expect([...needs].sort()).toEqual([...testJobs, "build"].sort());
    expect(deploy.if).toMatch(MAIN_ONLY);
    expect(stepsText(deploy)).toContain("actions/deploy-pages");
  });

  it("Red push does not deploy: no job overrides the default success gate", () => {
    // Arrange
    const gated = [jobs.build!, jobs.deploy!];

    // Act
    const overrides = gated.filter((job) => /always\(\)|failure\(\)|cancelled\(\)|success\(\) \|\|/.test(job.if ?? ""));

    // Assert
    expect(overrides).toEqual([]);
    expect(needsOf(jobs.build!).sort()).toEqual([...testJobs].sort());
    expect(jobs.build!.if).toMatch(MAIN_ONLY);
  });

  it("Smoke suite gates the pipeline: a Docker-capable job runs the Compose suite and deploy needs it", () => {
    // Arrange
    const compose = jobs.compose!;

    // Act
    const runsSmoke = stepsText(compose).includes("pnpm test:compose");

    // Assert
    expect(runsSmoke).toBe(true);
    expect(compose["runs-on"]).toBe("ubuntu-latest");
    expect(compose.container).toBeUndefined();
    expect(needsOf(jobs.deploy!)).toContain("compose");
  });

  it("Toolchain smoke gates the build and deployment", () => {
    // Arrange
    const toolchain = jobs["toolchain-smoke"]!;

    // Act
    const text = toolchain ? stepsText(toolchain) : "";

    // Assert
    expect(toolchain["runs-on"]).toBe("ubuntu-latest");
    expect(toolchain.container).toBeUndefined();
    expect(text).toContain("pnpm test:toolchain");
    expect(needsOf(jobs.build!)).toContain("toolchain-smoke");
    expect(needsOf(jobs.deploy!)).toContain("toolchain-smoke");
  });

  it("runs accessibility and end-to-end jobs through Compose without nested Node setup", () => {
    // Arrange
    const accessibility = jobs.a11y!;
    const endToEnd = jobs.e2e!;

    // Act
    const accessibilityText = stepsText(accessibility);
    const endToEndText = stepsText(endToEnd);
    const setupNodes = [accessibility, endToEnd].flatMap((job) =>
      (job.steps ?? []).filter((step) => step.uses === "actions/setup-node@v4"),
    );

    // Assert
    expect(accessibility.container).toBeUndefined();
    expect(endToEnd.container).toBeUndefined();
    expect(accessibilityText).toContain("docker compose run --rm browser-test");
    expect(endToEndText).toContain("docker compose run --rm e2e");
    expect(setupNodes).toEqual([]);
  });

  it("Legacy engine image derives from the pinned image", () => {
    // Arrange
    const dockerfile = readFileSync(join(ROOT, "Dockerfile"), "utf8");

    // Act
    const stage = dockerfile.match(/FROM ([^\n]+) AS e2e-legacy([\s\S]*)?(?=\nFROM |\s*$)/)?.slice(1) ?? [];

    // Assert
    expect(stage[0]).toBe("mcr.microsoft.com/playwright:v1.66.0-noble");
    expect(stage[1]).toContain("706915");
    expect(stage[1]).toMatch(/sha256sum\s+-c/);
  });

  it("Cross-browser engines come from the image", () => {
    // Arrange
    const compose = readFileSync(join(ROOT, "compose.yaml"), "utf8");
    const dockerfile = readFileSync(join(ROOT, "Dockerfile"), "utf8");
    const text = compose.replace(/\s+/g, " ");

    // Act
    const servicesInstallBrowsers = /playwright install/i.test(text);

    // Assert
    expect(text).toContain("e2e:");
    expect(text).toContain("target: browser-toolchain");
    expect(dockerfile).toContain("FROM mcr.microsoft.com/playwright:v1.66.0-noble AS browser-toolchain");
    expect(servicesInstallBrowsers).toBe(false);
  });

  it("Post-deploy smoke runs", () => {
    // Arrange
    const triggers = liveWorkflow?.on ?? {};
    const smoke = liveWorkflow?.jobs["live-smoke"];
    const matrix = JSON.stringify(smoke?.strategy);

    // Act
    const runText = smoke ? stepsText(smoke) : "";

    // Assert
    expect(triggers).toHaveProperty("workflow_run");
    expect(triggers).toHaveProperty("schedule");
    expect(triggers).toHaveProperty("workflow_dispatch");
    expect(runText).toContain("docker compose run --rm e2e-live");
    expect(matrix).toContain("chromium");
    expect(matrix).toContain("firefox");
    expect(matrix).toContain("webkit");
    expect(matrix).toContain("chromium79");
  });

  it("Live smoke failure only reports", () => {
    // Arrange
    const jobs = liveWorkflow?.jobs ?? {};

    // Act
    const dependencies = Object.values(jobs).flatMap((job) => needsOf(job));
    const text = liveWorkflow ? JSON.stringify(liveWorkflow) : "";

    // Assert
    expect(dependencies).toEqual([]);
    expect(text).not.toContain("actions/deploy-pages");
    expect(text).not.toContain("deploy");
  });

  it("An engine failure blocks deployment", () => {
    // Arrange
    const modern = jobs.e2e;
    const legacy = jobs["e2e-legacy"];
    const matrix = JSON.stringify(modern?.strategy);

    // Act
    const modernText = modern ? stepsText(modern) : "";
    const legacyText = legacy ? stepsText(legacy) : "";
    const gatedNeeds = [needsOf(jobs.build!), needsOf(jobs.deploy!)];

    // Assert
    expect(modern?.container).toBeUndefined();
    expect(matrix).toContain("chromium");
    expect(matrix).toContain("firefox");
    expect(matrix).toContain("webkit");
    expect(modernText).toContain("docker compose run --rm e2e");
    expect(JSON.stringify(modern)).toContain("E2E_ENGINES");
    expect(legacyText).toContain("docker compose run --rm e2e-legacy");
    for (const needs of gatedNeeds) {
      expect(needs).toContain("e2e");
      expect(needs).toContain("e2e-legacy");
    }
  });

  it("host jobs use the Node file pin and the single bootstrap script", () => {
    // Arrange
    const hostJobs = Object.entries(jobs).filter(([, job]) =>
      (job.steps ?? []).some((step) => step.uses === "actions/setup-node@v4"),
    );

    // Act
    const drift = hostJobs.flatMap(([name, job]) => {
      const setupNode = job.steps?.find((step) => step.uses === "actions/setup-node@v4");
      const text = stepsText(job);
      return [
        setupNode?.with?.["node-version-file"] !== ".node-version" ? `${name}: node pin` : "",
        text.includes("scripts/bootstrap-toolchain.sh") ? "" : `${name}: bootstrap`,
      ].filter(Boolean);
    });
    const unit = jobs["unit-integration"]!;
    const text = stepsText(unit);
    const unitIndex = text.indexOf("pnpm test:unit");
    const integrationIndex = text.indexOf("pnpm test:integration");

    // Assert
    expect(unit.container).toBeUndefined();
    expect(hostJobs.length).toBeGreaterThan(0);
    expect(drift).toEqual([]);
    expect(text).toContain("pnpm install --frozen-lockfile");
    expect(unitIndex).toBeGreaterThanOrEqual(0);
    expect(integrationIndex).toBeGreaterThan(unitIndex);
    expect(stepsText(jobs["lint-workflows"]!)).toContain("rhysd/actionlint");
  });

  it("gives deploy only the Pages permissions, serialized by the pages concurrency group", () => {
    // Arrange
    const deploy = jobs.deploy!;

    // Act
    const permissions = deploy.permissions;

    // Assert
    expect(permissions).toEqual({ pages: "write", "id-token": "write" });
    expect(deploy.concurrency).toEqual({ group: "pages", "cancel-in-progress": false });
  });

  it("CI maps the secret to the variable: the TMDB secret reaches the build job only", () => {
    // Arrange
    const withKey = Object.entries(jobs).filter(([, job]) => JSON.stringify(job).includes("PUBLIC_TMDB_API_KEY"));
    const withSecret = Object.entries(jobs).filter(([, job]) => JSON.stringify(job).includes("secrets.TMDB_API_KEY"));

    // Act
    const [name, job] = withKey[0]!;
    const buildStep = job!.steps!.find((s) => s.env?.PUBLIC_TMDB_API_KEY);

    // Assert
    expect(withKey).toHaveLength(1);
    expect(withSecret.map(([n]) => n)).toEqual(["build"]);
    expect(name).toBe("build");
    expect(buildStep?.env?.PUBLIC_TMDB_API_KEY).toBe("${{ secrets.TMDB_API_KEY }}");
    expect(stepsText(jobs.build!)).toContain("pnpm build");
  });
});
