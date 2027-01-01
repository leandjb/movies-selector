import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

const workflowFiles = readdirSync(join(ROOT, ".github/workflows"))
  .filter((name) => name.endsWith(".yml"))
  .map((name) => join(ROOT, ".github/workflows", name));

describe("toolchain pins", () => {
  it("pins the Node version in every Node image", () => {
    // Arrange
    const nodePath = join(ROOT, ".node-version");
    const nodeVersion = existsSync(nodePath) ? readFileSync(nodePath, "utf8").trim() : "";
    const dockerfile = readFileSync(join(ROOT, "Dockerfile"), "utf8");

    // Act
    const nodeImages = [...dockerfile.matchAll(/^FROM node:([^\s]+)(?:\s|$)/gm)].map((match) => match[1]);

    // Assert
    expect(nodeVersion).toMatch(/^24\.\d+\.\d+$/);
    expect(nodeImages.length).toBeGreaterThan(0);
    expect(nodeImages).toEqual(nodeImages.map(() => `${nodeVersion}-bookworm-slim`));
  });

  it("pins Corepack to the registry-published integrity", () => {
    // Arrange
    const envPath = join(ROOT, "scripts/toolchain.env");
    const env = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
    const metadata = execFileSync("curl", ["-fsSL", "https://registry.npmjs.org/corepack/0.37.0"], {
      encoding: "utf8",
    });

    // Act
    const values = Object.fromEntries(
      env
        .split("\n")
        .filter((line) => line && !line.startsWith("#"))
        .map((line) => {
          const separator = line.indexOf("=");
          return [line.slice(0, separator), line.slice(separator + 1)];
        }),
    );
    const publishedIntegrity = (JSON.parse(metadata) as { dist: { integrity: string } }).dist.integrity;

    // Assert
    expect(values.COREPACK_VERSION).toBe("0.37.0");
    expect(values.COREPACK_SHA512).toMatch(/^sha512-/);
    expect(values.COREPACK_SHA512).toBe(publishedIntegrity);
  });

  it("keeps pnpm bootstrap versions out of image and workflow files", () => {
    // Arrange
    const packageJson = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
      packageManager: string;
    };
    const pnpmVersion = packageJson.packageManager.split("@")[1]!;
    const files = [join(ROOT, "Dockerfile"), join(ROOT, "compose.yaml"), ...workflowFiles];

    // Act
    const forbidden = files.flatMap((file) => {
      const content = readFileSync(file, "utf8");
      return ["get.pnpm.io", "PNPM_VERSION", pnpmVersion].filter((token) => content.includes(token)).map((token) => ({
        file,
        token,
      }));
    });

    // Assert
    expect(forbidden).toEqual([]);
  });

  it("does not invoke npm or npx from repository scripts", () => {
    // Arrange
    const scriptFiles = readdirSync(join(ROOT, "scripts")).map((name) => join(ROOT, "scripts", name));

    // Act
    const invocations = scriptFiles.flatMap((file) => {
      const content = readFileSync(file, "utf8");
      return /(?:^|[\s;&|])(npm|npx)(?:\s|$)/m.exec(content)?.slice(1) ?? [];
    });

    // Assert
    expect(invocations).toEqual([]);
  });
});
