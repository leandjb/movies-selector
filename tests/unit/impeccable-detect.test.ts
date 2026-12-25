import { execFile } from "node:child_process";
import { inject, describe, expect, it } from "vitest";
import { promisify } from "node:util";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "../support/files";

const run = promisify(execFile);

interface Finding {
  file?: string;
  rule?: string;
  id?: string;
  message?: string;
}

async function detect(target: string): Promise<{ findings: Finding[]; stderr: string }> {
  const { stdout, stderr } = await run("pnpm", ["exec", "impeccable", "detect", target, "--json"], { cwd: ROOT, maxBuffer: 16 * 1024 * 1024 });
  return { findings: JSON.parse(stdout.slice(stdout.indexOf("["))) as Finding[], stderr };
}

describe("impeccable design detector", () => {
  it("Detector passes: the built site has no findings beyond those registered with a reason", async () => {
    // Arrange
    const site = inject("builtSite");

    // Act
    const { findings } = await detect(site);

    // Assert
    expect(findings).toEqual([]);
  });

  it("resolves the built stylesheet, so colour and custom-property rules actually ran", async () => {
    // Arrange
    const site = inject("builtSite");

    // Act
    const { stderr } = await detect(site);

    // Assert
    expect(stderr).not.toContain("could not read linked stylesheet");
  });

  it("registers every ignore with a recorded reason", () => {
    // Arrange
    const config = JSON.parse(readFileSync(join(ROOT, ".impeccable/config.json"), "utf8")) as {
      detector: { ignoreRules: Array<{ reason?: string }>; ignoreFiles: Array<{ reason?: string }>; ignoreValues: Array<{ reason?: string }> };
    };

    // Act
    const entries = [...config.detector.ignoreRules, ...config.detector.ignoreFiles, ...config.detector.ignoreValues];

    // Assert
    expect(entries.filter((e) => !e.reason || e.reason.trim().length < 10)).toEqual([]);
  });
});
