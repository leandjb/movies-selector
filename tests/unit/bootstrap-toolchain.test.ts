import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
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

type FixtureMode =
  | "pinned"
  | "missing"
  | "mismatch"
  | "shadowed"
  | "nothing-writable"
  | "no-layout"
  | "no-layout-writable";

const TOOLS = [
  "sh", "dirname", "mkdir", "mktemp", "rm", "tar", "openssl", "cp", "mv", "ln",
  "chmod", "readlink", "grep", "printf", "cat", "gzip",
];

const STALE_COREPACK =
  '#!/bin/sh\nprintf "%s\\n" "$*" >> "$FAKE_LOG"\nif [ "$1" = "--version" ]; then printf "0.36.0\\n"; fi\n';

function bootstrapFixture(mode: FixtureMode): {
  log: string;
  binDir: string;
  installDir: string;
  activeBinDir: string;
  activePackageDir: string;
  env: NodeJS.ProcessEnv;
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
  const activeBinDir = join(root, "active/bin");
  const activePackageDir = join(root, "active/lib/node_modules/corepack");
  // Link only the tools the script needs so a Corepack on the host PATH cannot leak in.
  const toolsDir = join(root, "tools");
  mkdirSync(toolsDir);
  for (const tool of TOOLS) {
    const found = execFileSync("sh", ["-c", `command -v ${tool}`], { encoding: "utf8" }).trim();
    symlinkSync(found, join(toolsDir, tool));
  }
  let searchPath = `${binDir}:${toolsDir}`;
  if (mode === "shadowed") {
    mkdirSync(activeBinDir, { recursive: true });
    mkdirSync(join(activePackageDir, "dist"), { recursive: true });
    writeFileSync(join(activePackageDir, "package.json"), '{"name":"corepack","version":"0.36.0"}\n');
    writeExecutable(join(activePackageDir, "dist/corepack.js"), STALE_COREPACK);
    symlinkSync("../lib/node_modules/corepack/dist/corepack.js", join(activeBinDir, "corepack"));
    searchPath = `${activeBinDir}:${searchPath}`;
  }
  if (mode === "no-layout" || mode === "no-layout-writable") {
    mkdirSync(activeBinDir, { recursive: true });
    writeExecutable(join(activeBinDir, "corepack"), STALE_COREPACK);
    searchPath = `${activeBinDir}:${searchPath}`;
  }
  if (mode === "nothing-writable" || mode === "no-layout") {
    writeExecutable(join(binDir, "sudo"), "#!/bin/sh\nexit 1\n");
    mkdirSync(join(root, "locked"));
    chmodSync(join(root, "locked"), 0o555);
    if (mode === "no-layout") chmodSync(activeBinDir, 0o555);
  }
  const lockedInstall = join(root, "locked/install");
  const env = {
    ...process.env,
    PATH: searchPath,
    FAKE_ARCHIVE: archive,
    FAKE_LOG: log,
    TOOLCHAIN_ENV_FILE: envFile,
    COREPACK_INSTALL_DIR:
      mode === "shadowed" || mode === "nothing-writable" ? lockedInstall : installDir,
    COREPACK_BIN_DIR: mode === "nothing-writable" ? join(root, "locked/bin") : linkedBinDir,
  };
  if (mode === "shadowed") {
    mkdirSync(join(root, "locked"));
    chmodSync(join(root, "locked"), 0o555);
  }
  return {
    log,
    binDir,
    installDir: mode === "shadowed" || mode === "nothing-writable" ? lockedInstall : installDir,
    activeBinDir,
    activePackageDir,
    env,
    root,
    run: () => spawnSync("sh", [SCRIPT], { cwd: ROOT, env, encoding: "utf8" }),
  };
}

// Root ignores directory permissions, so unwritable-target fixtures only apply to unprivileged users.
const isRoot = process.getuid?.() === 0;

describe("bootstrap toolchain", () => {
  it("does not download when pinned Corepack is already present", () => {
    // Arrange
    const fixture = bootstrapFixture("pinned");

    // Act
    const result = fixture.run();
    const log = existsSync(fixture.log) ? readFileSync(fixture.log, "utf8") : "";
    rmSync(fixture.root, { recursive: true, force: true });

    // Assert
    expect(result.stderr).toBe("");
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
    expect(result.stderr).toBe("");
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

  it("replaces a PATH-shadowed active Corepack in place without privilege", () => {
    // Arrange
    const fixture = bootstrapFixture("shadowed");

    // Act
    const result = fixture.run();
    const version = spawnSync("corepack", ["--version"], { env: fixture.env, encoding: "utf8" });
    const log = existsSync(fixture.log) ? readFileSync(fixture.log, "utf8") : "";
    const leftovers = readdirSync(join(fixture.activePackageDir, ".."));
    const defaultPrefixUsed = existsSync(fixture.installDir);
    chmodSync(join(fixture.root, "locked"), 0o755);
    rmSync(fixture.root, { recursive: true, force: true });

    // Assert
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(version.stdout.trim()).toBe("0.37.0");
    expect(log).toContain("download");
    expect(log).toContain("enable");
    expect(log).toContain("prepare --activate");
    expect(leftovers).toEqual(["corepack"]);
    expect(defaultPrefixUsed).toBe(false);
  });

  it.skipIf(isRoot)("fails with an actionable message when nothing is writable", () => {
    // Arrange
    const fixture = bootstrapFixture("nothing-writable");

    // Act
    const result = fixture.run();
    const log = existsSync(fixture.log) ? readFileSync(fixture.log, "utf8") : "";
    const installed = existsSync(join(fixture.installDir, "dist/corepack.js"));
    chmodSync(join(fixture.root, "locked"), 0o755);
    rmSync(fixture.root, { recursive: true, force: true });

    // Assert
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(fixture.installDir);
    expect(result.stderr).toContain("sudo");
    expect(log).not.toContain("enable");
    expect(installed).toBe(false);
  });

  it.skipIf(isRoot)("fails when the active Corepack has no package layout and cannot be relinked", () => {
    // Arrange
    const fixture = bootstrapFixture("no-layout");

    // Act
    const result = fixture.run();
    const log = existsSync(fixture.log) ? readFileSync(fixture.log, "utf8") : "";
    const installed = existsSync(join(fixture.installDir, "dist/corepack.js"));
    chmodSync(fixture.activeBinDir, 0o755);
    chmodSync(join(fixture.root, "locked"), 0o755);
    rmSync(fixture.root, { recursive: true, force: true });

    // Assert
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(fixture.activeBinDir);
    expect(log).not.toContain("enable");
    expect(installed).toBe(false);
  });

  it("relinks an active Corepack without package layout when its directory is writable", () => {
    // Arrange
    const fixture = bootstrapFixture("no-layout-writable");

    // Act
    const result = fixture.run();
    const version = spawnSync("corepack", ["--version"], { env: fixture.env, encoding: "utf8" });
    const installed = existsSync(join(fixture.installDir, "dist/corepack.js"));
    rmSync(fixture.root, { recursive: true, force: true });

    // Assert
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(version.stdout.trim()).toBe("0.37.0");
    expect(installed).toBe(true);
  });
});
