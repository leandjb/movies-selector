#!/usr/bin/env node

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const SKIPPED_DIRECTORIES = new Set([".git", ".astro", "coverage", "dist", "node_modules"]);
const GLOBAL_PRUNE = /\bdocker\s+(?:system|container|volume|image|network)\s+prune\b/g;

function option(args, name, fallback) {
  const index = args.indexOf(name);
  if (index >= 0 && args[index + 1]) return args[index + 1];
  return fallback;
}

function walk(directory) {
  if (!existsSync(directory)) return [];
  const files = [];
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) {
      if (!SKIPPED_DIRECTORIES.has(entry)) files.push(...walk(path));
    } else {
      files.push(path);
    }
  }
  return files.sort();
}

function sourceKind(path, root) {
  const file = relative(root, path).replaceAll("\\", "/");
  if (file === "package.json") return "package-script";
  if (/^(README|AGENTS)\.md$/i.test(file)) return "readme";
  if (file.startsWith(".github/workflows/")) return "workflow";
  if (file.startsWith("openspec/")) return "openspec";
  if (file.startsWith("tests/")) return "test";
  if (file.startsWith("scripts/")) return "script";
  return null;
}

function readStaticConsumers(root) {
  const records = [];
  for (const file of walk(root)) {
    const source = sourceKind(file, root);
    if (!source || file.endsWith("docker-maintenance.mjs")) continue;
    const text = readFileSync(file, "utf8");
    if (file.endsWith("package.json")) {
      const packageJson = JSON.parse(text);
      for (const [name, command] of Object.entries(packageJson.scripts ?? {})) {
        records.push({ file: relative(root, file).replaceAll("\\", "/"), source, text: String(command), reference: name });
      }
      continue;
    }
    records.push({
      file: relative(root, file).replaceAll("\\", "/"),
      source,
      text,
      reference: relative(root, file).replaceAll("\\", "/"),
    });
  }
  return records;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function mentionsComposeService(text, service) {
  const command = new RegExp(
    `docker\\s+compose\\s+(?:run(?:\\s+-[^\\s]+)*\\s+|up(?:\\s+-[^\\s]+)*\\s+)${escapeRegExp(service)}(?=$|[^a-z0-9_-])`,
    "i",
  );
  return command.test(text);
}

function composeServiceReferences(text) {
  const references = [];
  const command = /\bdocker\s+compose\s+(?:run|up)\s+([^`"';&|\n]+)/g;
  const valueFlags = new Set([
    "--env-file",
    "--profile",
    "--project-directory",
    "--project-name",
    "--wait-timeout",
    "-p",
    "-f",
  ]);
  for (const match of text.matchAll(command)) {
    const tokens = match[1].trim().split(/\s+/);
    let skipNext = false;
    for (const raw of tokens) {
      const token = raw.replace(/[),.:]+$/, "");
      if (skipNext) {
        skipNext = false;
        continue;
      }
      if (token.startsWith("-")) {
        if (valueFlags.has(token)) skipNext = true;
        continue;
      }
      if (/^\d+$/.test(token)) continue;
      references.push(token);
      break;
    }
  }
  return references;
}

function parseDockerfile(root) {
  const path = join(root, "Dockerfile");
  const text = existsSync(path) ? readFileSync(path, "utf8") : "";
  const stages = new Map();
  const argumentsByStage = new Map();
  let currentStage;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const from = /^FROM\s+\S+(?:\s+AS\s+([a-zA-Z0-9_.-]+))?$/i.exec(line);
    if (from?.[1]) {
      currentStage = from[1];
      const base = line.match(/^FROM\s+([^\s]+)\s+AS\s+/i)?.[1];
      stages.set(currentStage, { name: currentStage, base, dependencies: base ? [base] : [] });
      argumentsByStage.set(currentStage, []);
      continue;
    }
    const copyFrom = /^COPY\s+--from=([^\s]+)/i.exec(line);
    if (copyFrom && currentStage) {
      const stage = stages.get(currentStage);
      if (!stage.dependencies.includes(copyFrom[1])) stage.dependencies.push(copyFrom[1]);
      continue;
    }
    const argument = /^ARG\s+([a-zA-Z_][a-zA-Z0-9_]*)/.exec(line);
    if (argument && currentStage) {
      argumentsByStage.get(currentStage).push({
        name: argument[1],
        used: new RegExp(`\\$\\{?${escapeRegExp(argument[1])}(?:\\}|\\b)`).test(
          text.slice(text.indexOf(`AS ${currentStage}`) + `AS ${currentStage}`.length),
        ),
      });
    }
  }
  return { text, stages, argumentsByStage };
}

function namedResource(value) {
  if (typeof value === "string") {
    if (value.startsWith(".") || value.startsWith("/") || value.includes(":\\") && !value.includes(":/")) return null;
    return value.split(":")[0] || null;
  }
  if (value && typeof value === "object" && value.type === "volume") return value.source ?? null;
  return null;
}

function networkNames(value) {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") return Object.keys(value);
  return [];
}

function audit(root, composePath) {
  const compose = JSON.parse(readFileSync(composePath, "utf8"));
  const services = compose.services ?? {};
  const consumers = readStaticConsumers(root);
  const dockerfile = parseDockerfile(root);
  const declaredVolumes = new Set(Object.keys(compose.volumes ?? {}));
  const declaredNetworks = new Set(Object.keys(compose.networks ?? {}));
  const legacyRequired = consumers.some((consumer) =>
    consumer.source === "openspec" && /Chromium\s*79/i.test(consumer.text),
  );
  const errors = [];
  const artifacts = [];
  const retainedServices = new Set();
  const protectedServices = new Set();
  const serviceConsumers = new Map();

  for (const service of Object.keys(services)) {
    const matches = consumers
      .filter((consumer) => mentionsComposeService(consumer.text, service))
      .map(({ file, source, reference }) => ({ file, source, reference }));
    serviceConsumers.set(service, matches);
    if (matches.length > 0) retainedServices.add(service);
    if (legacyRequired && service === "e2e-legacy" && matches.length > 0) protectedServices.add(service);
  }

  const retainedStages = new Set();
  const protectedStages = new Set();
  for (const service of retainedServices) {
    const target = services[service]?.build?.target;
    if (!target) continue;
    if (!dockerfile.stages.has(target)) errors.push(`${service}: Dockerfile stage ${target} not found`);
    else retainedStages.add(target);
    if (legacyRequired && target === "e2e-legacy") protectedStages.add(target);
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (const stage of [...retainedStages]) {
      for (const dependency of dockerfile.stages.get(stage)?.dependencies ?? []) {
        if (dockerfile.stages.has(dependency) && !retainedStages.has(dependency)) {
          retainedStages.add(dependency);
          changed = true;
        }
      }
    }
  }

  for (const [service, config] of Object.entries(services)) {
    const consumersForService = serviceConsumers.get(service) ?? [];
    const state = protectedServices.has(service)
      ? "protected-legacy"
      : retainedServices.has(service)
        ? "retained"
        : "removable";
    artifacts.push({ type: "service", name: service, state, consumers: consumersForService });

    if (config.image) {
      artifacts.push({
        type: "image",
        name: config.image,
        state,
        consumers: [{ file: "compose-config", source: "compose-service", reference: service }],
      });
    }
  }

  for (const [stage, details] of dockerfile.stages) {
    const targetConsumers = [...retainedServices]
      .filter((service) => services[service]?.build?.target === stage)
      .map((service) => ({ file: "compose-config", source: "compose-target", reference: service }));
    const dependentConsumers = [...retainedStages]
      .filter((candidate) =>
        dockerfile.stages.get(candidate)?.dependencies.includes(stage) && candidate !== stage,
      )
      .map((dependent) => ({ file: "Dockerfile", source: "dockerfile-stage", reference: dependent }));
    const state = protectedStages.has(stage)
      ? "protected-legacy"
      : retainedStages.has(stage)
        ? "retained"
        : "removable";
    artifacts.push({
      type: "stage",
      name: details.name,
      state,
      consumers: [...targetConsumers, ...dependentConsumers],
    });
  }

  for (const volume of declaredVolumes) {
    const uses = Object.entries(services)
      .filter(([, config]) => (config.volumes ?? []).some((item) => namedResource(item) === volume))
      .map(([service]) => service);
    const retained = uses.some((service) => retainedServices.has(service));
    artifacts.push({
      type: "volume",
      name: volume,
      state: retained ? "retained" : "removable",
      consumers: uses.map((service) => ({ file: "compose-config", source: "compose-service", reference: service })),
    });
  }

  for (const network of declaredNetworks) {
    const uses = Object.entries(services)
      .filter(([, config]) => networkNames(config.networks).includes(network))
      .map(([service]) => service);
    const retained = uses.some((service) => retainedServices.has(service));
    artifacts.push({
      type: "network",
      name: network,
      state: retained ? "retained" : "removable",
      consumers: uses.map((service) => ({ file: "compose-config", source: "compose-service", reference: service })),
    });
  }

  for (const [stage, args] of dockerfile.argumentsByStage) {
    for (const argument of args) {
      const buildConsumers = Object.entries(services)
        .filter(([service, config]) =>
          config.build?.target === stage &&
          retainedServices.has(service) &&
          Object.prototype.hasOwnProperty.call(config.build.args ?? {}, argument.name),
        )
        .map(([service]) => ({ file: "compose-config", source: "compose-build-argument", reference: service }));
      const retained = retainedStages.has(stage) && (argument.used || buildConsumers.length > 0);
      artifacts.push({
        type: "argument",
        name: argument.name,
        state: protectedStages.has(stage) && retained
          ? "protected-legacy"
          : retained
            ? "retained"
            : "removable",
        consumers: [
          ...(retainedStages.has(stage)
            ? [{ file: "Dockerfile", source: "dockerfile-argument", reference: stage }]
            : []),
          ...buildConsumers,
        ],
      });
    }
  }

  for (const consumer of consumers) {
    if (["package-script", "readme", "workflow", "openspec"].includes(consumer.source)) {
      for (const service of composeServiceReferences(consumer.text)) {
        if (/^<.+>$/.test(service)) continue;
        if (!Object.hasOwn(services, service)) {
          const error = `${consumer.file}: unsupported Compose service ${service}`;
          if (!errors.includes(error)) errors.push(error);
        }
      }
    }
    if (consumer.source === "openspec") continue;
    GLOBAL_PRUNE.lastIndex = 0;
    if (GLOBAL_PRUNE.test(consumer.text)) {
      errors.push(`${consumer.file}: global prune command is unsupported`);
    }
  }

  artifacts.sort((left, right) =>
    left.type.localeCompare(right.type) || left.name.localeCompare(right.name),
  );
  return {
    project: compose.name ?? null,
    artifacts,
    removable: artifacts.filter((artifact) => artifact.state === "removable"),
    retained: artifacts.filter((artifact) => artifact.state === "retained"),
    protectedLegacy: artifacts.filter((artifact) => artifact.state === "protected-legacy"),
    errors,
  };
}

function run(args) {
  const root = resolve(option(args, "--root", process.cwd()));
  const composePath = resolve(option(args, "--compose", join(root, "compose.json")));
  const output = resolve(option(args, "--output", join(root, "docker-maintenance-inventory.json")));
  const report = audit(root, composePath);
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`);
  if (report.errors.length > 0) {
    console.error("Docker maintenance inventory failed.");
    for (const error of report.errors) console.error(error);
  }
  return report.errors.length > 0 ? 1 : 0;
}

const [command, ...args] = process.argv.slice(2);
let status;
try {
  if (command === "audit") status = run(args);
  else throw new Error("Usage: docker-maintenance.mjs audit --compose <normalized-compose.json>");
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  status = 1;
}
process.exitCode = status;
