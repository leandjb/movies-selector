import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "../support/files";

const SCRIPT = join(ROOT, "scripts/bootstrap-toolchain.sh");

function writeExecutable(path: string, content: string): void {
  writeFileSync(path, content);
  chmodSync(path, 0o755);
}

function bootstrapFixture(mode: "pinned" | "missing" | "mismatch"): {
  log: string;
  binDir: string;
  installDir: string;
  run: () => ReturnType<typeof spawnSync>;
  root: string;
} {
  const root = mkdtempSync(join(tmpdir(), "shortlist-bootstrap-"));
  const binDir = join(root, "bin");
  const packageRoot = join(root, "archive");
  const distDir = join(packageRoot, "package/dist");
  const installDir = join(root, "install");
  const linkedBinDir = join(root, "usr-local-bin");
  const log = join(root, "calls.log");
  const archive = join(root, "corepack.tgz");
  const envFile = join(root, "toolchain.env");
  mkdirSync(binDir);
  mkdirSync(distDir, { recursive: true });
  symlinkSync(process.execPath, join(binDir, "node"));
  writeExecutable(
    join(distDir, "corepack.js"),
    '#!/bin/sh\nprintf "%s\\n" "$*" >> "$FAKE_LOG"\nif [ "$1" = "--version" ]; then printf "0.37.0\\n"; fi\n',
  );
  execFileSync("tar", ["-czf", archive, "-C", packageRoot, "package"]);
  const integrity = `sha512-${createHash("sha512").update(readFileSync(archive)).digest("base64")}`;
  writeFileSync(
    envFile,
    `COREPACK_VERSION=0.37.0\nCOREPACK_SHA512=${mode === "mismatch" ? `sha512-${"A".repeat(88)}` : integrity}\n`,
  );
  writeExecutable(
    join(binDir, "curl"),
    '#!/bin/sh\nprintf "download\\n" >> "$FAKE_LOG"\nwhile [ "$#" -gt 0 ]; do\n  if [ "$1" = "-o" ]; then cp "$FAKE_ARCHIVE" "$2"; exit 0; fi\n  shift\ndone\nexit 1\n',
  );
  if (mode === "pinned") {
    writeExecutable(
      join(binDir, "corepack"),
      '#!/bin/sh\nprintf "%s\\n" "$*" >> "$FAKE_LOG"\nif [ "$1" = "--version" ]; then printf "0.37.0\\n"; fi\n',
    );
  }
  const env = {
    ...process.env,
    PATH: `${binDir}:/usr/bin:/bin`,
    FAKE_ARCHIVE: archive,
    FAKE_LOG: log,
    TOOLCHAIN_ENV_FILE: envFile,
    COREPACK_INSTALL_DIR: installDir,
    COREPACK_BIN_DIR: linkedBinDir,
  };
  return {
    log,
    binDir,
    installDir,
    root,
    run: () => spawnSync("sh", [SCRIPT], { cwd: ROOT, env, encoding: "utf8" }),
  };
}

describe("bootstrap toolchain", () => {
  it("does not download when pinned Corepack is already present", () => {
    // Arrange
    const fixture = bootstrapFixture("pinned");

    // Act
    const result = fixture.run();
    const log = existsSync(fixture.log) ? readFileSync(fixture.log, "utf8") : "";
    rmSync(fixture.root, { recursive: true, force: true });

    // Assert
    expect(result.status).toBe(0);
    expect(log).toContain("--version");
    expect(log).toContain("enable");
    expect(log).toContain("prepare --activate");
    expect(log).not.toContain("download");
  });

  it("installs and activates when Corepack is missing", () => {
    // Arrange
    const fixture = bootstrapFixture("missing");

    // Act
    const result = fixture.run();
    const log = existsSync(fixture.log) ? readFileSync(fixture.log, "utf8") : "";
    const installed = existsSync(join(fixture.installDir, "dist/corepack.js"));
    rmSync(fixture.root, { recursive: true, force: true });

    // Assert
    expect(result.status).toBe(0);
    expect(log).toContain("download");
    expect(log).toContain("enable");
    expect(log).toContain("prepare --activate");
    expect(installed).toBe(true);
  });

  it("fails without activation when archive integrity does not match", () => {
    // Arrange
    const fixture = bootstrapFixture("mismatch");

    // Act
    const result = fixture.run();
    const log = existsSync(fixture.log) ? readFileSync(fixture.log, "utf8") : "";
    const installed = existsSync(join(fixture.installDir, "dist/corepack.js"));
    rmSync(fixture.root, { recursive: true, force: true });

    // Assert
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("integrity");
    expect(log).toContain("download");
    expect(log).not.toContain("enable");
    expect(log).not.toContain("prepare --activate");
    expect(installed).toBe(false);
  });
});
