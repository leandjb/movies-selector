import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkAaa } from "../support/aaa";
import { ROOT, walk } from "../support/files";

const packageJson = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
  packageManager: string;
};
const PINNED_PNPM = packageJson.packageManager.replace(/^pnpm@/, "");
const PINNED_COREPACK = readFileSync(join(ROOT, "scripts/toolchain.env"), "utf8").match(
  /^COREPACK_VERSION=(.+)$/m,
)?.[1]!;

interface CommandResult {
  status: number | null;
  stdout: string;
  output: string;
}

function run(command: string, args: string[], env: Record<string, string | undefined> = {}): CommandResult {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, ...env },
    maxBuffer: 16 * 1024 * 1024,
  });
  return {
    status: result.status,
    stdout: (result.stdout ?? "").trim(),
    output: `${result.stdout ?? ""}\n${result.stderr ?? ""}`.trim(),
  };
}

function versions(lines: string): string[] {
  return lines.trim().split("\n").map((line) => line.trim()).filter(Boolean);
}

describe("toolchain smoke", () => {
  it("AAA conformance covers every test file", () => {
    // Arrange
    const files = walk(join(ROOT, "tests"), (name) => name.endsWith(".test.ts"));

    // Act
    const violations = files.flatMap((file) =>
      checkAaa(readFileSync(file, "utf8"), file).map(
        (violation) => `${file}:${violation.line} "${violation.title}": ${violation.reason}`,
      ),
    );

    // Assert
    expect(violations).toEqual([]);
  });

  it("Docker-only guards reject host accessibility and end-to-end execution", () => {
    // Arrange
    const environment = { SHORTLIST_CONTAINER: "" };

    // Act
    const accessibility = run("pnpm", ["test:a11y"], environment);
    const endToEnd = run("pnpm", ["test:e2e"], environment);

    // Assert
    expect(accessibility.status).not.toBe(0);
    expect(accessibility.output).toContain("docker compose run --rm browser-test");
    expect(endToEnd.status).not.toBe(0);
    expect(endToEnd.output).toContain("docker compose run --rm e2e");
  });

  it("the host, test image, and browser image report the pinned package-manager versions", () => {
    // Arrange
    const versionCommand = ["run", "--rm"];

    // Act
    const bootstrap = run(join(ROOT, "scripts/bootstrap-toolchain.sh"), []);
    const hostCorepack = run("corepack", ["--version"]);
    const hostPnpm = run("pnpm", ["--version"]);
    const testImage = run("docker", [
      "compose",
      ...versionCommand,
      "test",
      "sh",
      "-c",
      "corepack --version && pnpm --version",
    ]);
    const browserImage = run("docker", [
      "compose",
      ...versionCommand,
      "browser-test",
      "sh",
      "-c",
      "corepack --version && pnpm --version",
    ]);

    // Assert
    expect(bootstrap.status, bootstrap.output).toBe(0);
    expect(hostCorepack.status, hostCorepack.output).toBe(0);
    expect(hostPnpm.status, hostPnpm.output).toBe(0);
    expect(testImage.status, testImage.output).toBe(0);
    expect(browserImage.status, browserImage.output).toBe(0);
    expect(versions(hostCorepack.stdout).at(-1)).toBe(PINNED_COREPACK);
    expect(versions(hostPnpm.stdout).at(-1)).toBe(PINNED_PNPM);
    expect(versions(testImage.stdout).slice(-2)).toEqual([PINNED_COREPACK, PINNED_PNPM]);
    expect(versions(browserImage.stdout).slice(-2)).toEqual([PINNED_COREPACK, PINNED_PNPM]);
  }, 180_000);
});
