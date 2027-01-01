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
import ts from "typescript";

const LEVELS = ["unit", "integration", "a11y", "compose", "toolchain", "e2e", "e2e-live", "regression"];
const LEVEL_RANK = { unit: 0, integration: 1, a11y: 2 };
const TEST_LEVELS = {
  "tests/unit/": "unit",
  "tests/integration/": "integration",
  "tests/a11y/": "a11y",
  "tests/compose/": "compose",
  "tests/toolchain/": "toolchain",
  "tests/e2e-live/": "e2e-live",
  "tests/e2e/": "e2e",
};
const SCENARIO = /^####\s+Scenario:\s*(.+?)\s*$/;
const REQUIREMENT = /^###\s+Requirement:\s*(.+?)\s*$/;
const SECTION = /^##\s+(ADDED|MODIFIED|REMOVED)\s+Requirements\s*$/;

function option(args, name, fallback) {
  const index = args.indexOf(name);
  if (index >= 0 && args[index + 1]) return args[index + 1];
  return fallback;
}

function ensureParent(path) {
  mkdirSync(dirname(path), { recursive: true });
}

function writeJson(path, value) {
  ensureParent(path);
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function walk(directory, match) {
  if (!existsSync(directory)) return [];
  const files = [];
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) files.push(...walk(path, match));
    else if (match(entry)) files.push(path);
  }
  return files.sort();
}

function parseRequirements(markdown) {
  const requirements = [];
  for (const line of markdown.split(/\r?\n/)) {
    const requirement = REQUIREMENT.exec(line);
    if (requirement) {
      requirements.push({ name: requirement[1], scenarios: [] });
      continue;
    }
    const scenario = SCENARIO.exec(line);
    if (scenario && requirements.length > 0) requirements.at(-1).scenarios.push(scenario[1]);
  }
  return requirements;
}

function parseDelta(markdown) {
  const groups = { ADDED: [], MODIFIED: [], REMOVED: [] };
  let section;
  for (const line of markdown.split(/\r?\n/)) {
    const heading = SECTION.exec(line);
    if (heading) {
      section = heading[1];
    } else if (/^##\s/.test(line)) {
      section = undefined;
    } else if (section) {
      groups[section].push(line);
    }
  }
  return {
    added: parseRequirements(groups.ADDED.join("\n")),
    modified: parseRequirements(groups.MODIFIED.join("\n")),
    removed: parseRequirements(groups.REMOVED.join("\n")).map((item) => item.name),
  };
}

function changeIsComplete(changeDirectory) {
  const tasks = join(changeDirectory, "tasks.md");
  if (!existsSync(tasks)) return false;
  let sawTask = false;
  for (const line of readFileSync(tasks, "utf8").split(/\r?\n/)) {
    const checkbox = /^\s*-\s+\[([ xX])\]/.exec(line);
    if (!checkbox) continue;
    sawTask = true;
    if (checkbox[1].toLowerCase() !== "x") return false;
  }
  return sawTask;
}

function resolveChangeDirectory(root, name) {
  const changes = join(root, "openspec", "changes");
  const active = join(changes, name);
  if (existsSync(join(active, "tasks.md"))) return active;
  const archive = join(changes, "archive");
  if (!existsSync(archive)) return active;
  const archivedName = readdirSync(archive)
    .filter((entry) => entry === name || entry.endsWith(`-${name}`))
    .sort()
    .at(-1);
  return archivedName ? join(archive, archivedName) : active;
}

function capabilityState(root) {
  const state = new Map();
  const specs = join(root, "openspec", "specs");
  for (const file of walk(specs, (name) => name === "spec.md")) {
    const capability = relative(specs, dirname(file)).replaceAll("\\", "/");
    state.set(capability, parseRequirements(readFileSync(file, "utf8")));
  }

  const changes = join(root, "openspec", "changes");
  for (const entry of existsSync(changes) ? readdirSync(changes).sort() : []) {
    if (entry === "archive") continue;
    const change = join(changes, entry);
    if (!changeIsComplete(change)) continue;
    for (const file of walk(join(change, "specs"), (name) => name === "spec.md")) {
      const capability = relative(join(change, "specs"), dirname(file)).replaceAll("\\", "/");
      const delta = parseDelta(readFileSync(file, "utf8"));
      const current = new Map((state.get(capability) ?? []).map((item) => [item.name, item]));
      for (const name of delta.removed) current.delete(name);
      for (const requirement of delta.modified) current.set(requirement.name, requirement);
      for (const requirement of delta.added) current.set(requirement.name, requirement);
      state.set(capability, [...current.values()]);
    }
  }
  return state;
}

function collectTestTitles(root) {
  const titles = [];
  for (const file of walk(join(root, "tests"), (name) => name.endsWith(".test.ts"))) {
    const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    const visit = (node) => {
      if (ts.isCallExpression(node) && node.arguments.length > 0) {
        let callee = node.expression;
        while (ts.isCallExpression(callee)) callee = callee.expression;
        const rootName = ts.isIdentifier(callee)
          ? callee.text
          : ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression)
            ? callee.expression.text
            : "";
        const argument = node.arguments[0];
        let title;
        if (argument && ts.isStringLiteralLike(argument)) title = argument.text;
        else if (argument && ts.isTemplateExpression(argument)) {
          title = argument.head.text + argument.templateSpans.map((span) => `${span.literal.text}`).join("${}");
        }
        if ((rootName === "it" || rootName === "test") && title) {
          const filePath = relative(root, file).replaceAll("\\", "/");
          const level = Object.entries(TEST_LEVELS)
            .find(([prefix]) => filePath.startsWith(prefix))?.[1] ?? "repository";
          titles.push({ file: filePath, level, title });
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return titles;
}

function normalize(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function readOptionalJson(path, fallback) {
  return path ? JSON.parse(readFileSync(path, "utf8")) : fallback;
}

function inventory(root, removalsPath, placementsPath, aliasesPath, prerequisitesPath) {
  const capabilities = capabilityState(root);
  const titles = collectTestTitles(root);
  const requirementNames = new Set(
    [...capabilities.values()].flatMap((requirements) => requirements.map((item) => item.name)),
  );
  const placements = readOptionalJson(placementsPath, []);
  const aliases = readOptionalJson(aliasesPath, []);
  const prerequisites = readOptionalJson(prerequisitesPath, []);
  const rows = [];
  const missing = [];

  for (const [capability, requirements] of capabilities) {
    for (const requirement of requirements) {
      for (const scenario of requirement.scenarios) {
        const directMatches = titles.filter((test) => normalize(test.title).includes(normalize(scenario)));
        const aliasMatches = aliases
          .filter((alias) => alias.scenario === scenario)
          .flatMap((alias) => {
            const match = titles.find((test) =>
              test.file === alias.file &&
              normalize(test.title).includes(normalize(alias.title)),
            );
            return match ? [{ ...match, mappedBy: "alias" }] : [];
          });
        const matches = [...new Map(
          [...directMatches, ...aliasMatches].map((test) => [`${test.file}:${test.title}`, test]),
        ).values()];
        if (matches.length === 0) {
          missing.push(scenario);
          rows.push({ scenario, capability, requirement: requirement.name, level: null, file: null, title: null, state: "missing" });
          continue;
        }
        for (const test of matches) {
          const placement = placements.find((item) => item.scenario === scenario);
          const redundant = placement &&
            placement.minimumLevel in LEVEL_RANK &&
            test.level in LEVEL_RANK &&
            LEVEL_RANK[test.level] > LEVEL_RANK[placement.minimumLevel];
          rows.push({
            scenario,
            capability,
            requirement: requirement.name,
            level: test.level,
            classification: placement?.classification ?? null,
            file: test.file,
            title: test.title,
            state: redundant ? "redundant" : "active",
          });
        }
      }
    }
  }

  const errors = [];
  for (const alias of aliases) {
    const found = titles.some((test) =>
      test.file === alias.file &&
      normalize(test.title).includes(normalize(alias.title)),
    );
    if (!found) errors.push(`${alias.scenario}: alias test not found`);
  }
  for (const change of prerequisites) {
    if (!changeIsComplete(resolveChangeDirectory(root, change))) {
      errors.push(`prerequisite ${change} is incomplete`);
    }
  }

  const candidates = readOptionalJson(removalsPath, []);
  const removals = [];
  for (const candidate of candidates) {
    if (!candidate.category) {
      errors.push("removal candidate is missing a category");
      continue;
    }
    if (!candidate.requirement) {
      errors.push(`${candidate.category}: missing superseding requirement`);
    } else if (!requirementNames.has(candidate.requirement)) {
      errors.push(`${candidate.category}: superseding requirement not found`);
    }
    if (!candidate.command) {
      errors.push(`${candidate.category}: missing cleanup command`);
    }
    if (!candidate.source?.file || !candidate.source?.title) {
      errors.push(`${candidate.category}: missing source test`);
      continue;
    }
    if (!candidate.replacement?.file || !candidate.replacement?.title) {
      errors.push(`${candidate.category}: missing replacement link`);
      continue;
    }
    const replacement = titles.find((test) =>
      test.file === candidate.replacement.file &&
      normalize(test.title) === normalize(candidate.replacement.title),
    );
    if (!replacement) {
      errors.push(`${candidate.category}: replacement test not found`);
      continue;
    }
    removals.push({
      category: candidate.category,
      state: "obsolete",
      requirement: candidate.requirement,
      command: candidate.command,
      source: candidate.source,
      replacement,
    });
  }

  const physicalLevels = Object.fromEntries(
    [...new Set(Object.values(TEST_LEVELS))].map((level) => [
      level,
      { count: titles.filter((test) => test.level === level).length },
    ]),
  );
  const levels = {
    ...physicalLevels,
    regression: {
      count: rows.filter((row) => row.classification === "regression" && row.state !== "missing").length,
    },
  };
  const scenarios = [...new Set([...capabilities.values()].flatMap((items) =>
    items.flatMap((item) => item.scenarios),
  ))].sort();

  return {
    scenarioCount: scenarios.length,
    scenarios,
    levels,
    rows,
    missing: [...new Set(missing)].sort(),
    removals,
    errors,
  };
}

function runInventory(args) {
  const root = resolve(option(args, "--root", process.cwd()));
  const output = resolve(option(args, "--output", join(root, "test-maintenance-inventory.json")));
  const report = inventory(
    root,
    option(args, "--removals"),
    option(args, "--placements"),
    option(args, "--aliases"),
    option(args, "--prerequisites"),
  );
  writeJson(output, report);
  const failed = report.errors.length > 0 || report.missing.length > 0;
  if (failed) {
    console.error("Test maintenance inventory failed.");
    for (const scenario of report.missing) {
      console.error(`Missing scenario: ${scenario}`);
    }
    for (const error of report.errors) {
      console.error(`Inventory error: ${error}`);
    }
  }
  return failed ? 1 : 0;
}

function compareReports(before, after) {
  const errors = [];
  const levels = {};
  const beforeScenarios = new Set(before.scenarios ?? []);
  const afterScenarios = new Set(after.scenarios ?? []);
  const coverageUnchanged = beforeScenarios.size === afterScenarios.size &&
    [...beforeScenarios].every((scenario) => afterScenarios.has(scenario));
  if (before.scenarios && after.scenarios && !coverageUnchanged) {
    errors.push("active scenario coverage changed");
  }
  const unchangedScenarios = after.scenarioCount === before.scenarioCount;
  for (const level of LEVELS) {
    const beforeLevel = before.levels[level];
    const afterLevel = after.levels[level];
    if (!beforeLevel || !afterLevel) {
      errors.push(`${level} metrics are incomplete`);
      continue;
    }
    const countDelta = afterLevel.count - beforeLevel.count;
    const durationDelta = afterLevel.durationMs - beforeLevel.durationMs;
    levels[level] = { countDelta, durationDelta };
    if (!afterLevel.passed) errors.push(`${level} test level failed`);
    if (unchangedScenarios && countDelta > 0) errors.push(`${level} test count grew without new active scenarios`);
  }
  return {
    beforeScenarioCount: before.scenarioCount,
    afterScenarioCount: after.scenarioCount,
    levels,
    errors,
  };
}

function runCompare(args) {
  const beforePath = resolve(option(args, "--before"));
  const afterPath = resolve(option(args, "--after"));
  const output = resolve(option(args, "--output", "test-maintenance-comparison.json"));
  if (!beforePath || !afterPath) throw new Error("--before and --after are required");
  const report = compareReports(
    JSON.parse(readFileSync(beforePath, "utf8")),
    JSON.parse(readFileSync(afterPath, "utf8")),
  );
  writeJson(output, report);
  return report.errors.length > 0 ? 1 : 0;
}

const [command, ...args] = process.argv.slice(2);
let status;
try {
  if (command === "inventory") status = runInventory(args);
  else if (command === "compare") status = runCompare(args);
  else throw new Error("Usage: test-maintenance.mjs <inventory|compare> [options]");
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  status = 1;
}
process.exitCode = status;
