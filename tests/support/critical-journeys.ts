import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { walk } from "./files";

export const CRITICAL_JOURNEY_TITLES = [
  "First visit",
  "Voter count",
  "Voting",
  "Winner reveal",
  "Title search",
  "TMDB link",
  "IMDb link",
  "Gist import",
  "GitHub username import",
  "Board capacity",
  "Remove and Clear all",
  "Details and watch availability",
  "Failure recovery",
  "Persistence and blocked storage",
  "TV remote session",
  "Phone landscape session",
] as const;

export const CRITICAL_JOURNEY_LEVELS = ["unit", "integration", "a11y", "e2e"] as const;

export type CriticalJourneyLevel = (typeof CRITICAL_JOURNEY_LEVELS)[number];

export interface CriticalJourney {
  id: string;
  title: string;
  requirements: string[];
  tests: Record<CriticalJourneyLevel, string[]>;
  notApplicable?: Partial<Record<CriticalJourneyLevel, string>>;
}

export interface CriticalJourneyMatrix {
  journeys: CriticalJourney[];
}

interface InspectionOptions {
  canonicalTitles: readonly string[];
  available: Record<CriticalJourneyLevel, string[]>;
  requirements: string[];
  requireE2E?: boolean;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function inspectCriticalJourneyMatrix(
  matrix: CriticalJourneyMatrix,
  options: InspectionOptions,
): string[] {
  const issues: string[] = [];
  const actualTitles = matrix.journeys.map(({ title }) => title);

  for (const title of options.canonicalTitles) {
    if (!actualTitles.includes(title)) issues.push(`Missing critical journey: ${title}`);
  }
  for (const journey of matrix.journeys) {
    if (!options.canonicalTitles.includes(journey.title)) issues.push(`Unexpected critical journey: ${journey.title}`);
    if (journey.requirements.length === 0) {
      issues.push(`${journey.title}: no requirements named`);
    }
    for (const requirement of journey.requirements) {
      if (!options.requirements.includes(requirement)) {
        issues.push(`${journey.title}: requirement not found: ${requirement}`);
      }
    }
    for (const level of CRITICAL_JOURNEY_LEVELS) {
      const names = journey.tests[level] ?? [];
      const reason = journey.notApplicable?.[level]?.trim();
      if (names.length === 0 && !reason && !(level === "e2e" && options.requireE2E)) {
        issues.push(`${journey.title}: ${level} is empty without a notApplicable reason`);
      }
      if (level === "e2e" && options.requireE2E && names.length === 0) {
        issues.push(`${journey.title}: e2e coverage is incomplete`);
      }
      for (const name of names) {
        if (!options.available[level].some((available) => normalize(available).includes(normalize(name)))) {
          issues.push(`${journey.title}: ${level} test not found: ${name}`);
        }
      }
    }
  }

  const duplicateIds = matrix.journeys
    .map(({ id }) => id)
    .filter((id, index, ids) => ids.indexOf(id) !== index);
  for (const id of new Set(duplicateIds)) issues.push(`Duplicate critical journey id: ${id}`);
  return issues;
}

function levelFor(file: string, root: string): CriticalJourneyLevel | undefined {
  const path = relative(join(root, "tests"), file).split(/[/\\]/)[0];
  return CRITICAL_JOURNEY_LEVELS.includes(path as CriticalJourneyLevel) ? (path as CriticalJourneyLevel) : undefined;
}

function calledName(expression: ts.LeftHandSideExpression): string {
  if (ts.isIdentifier(expression)) return expression.text;
  if (ts.isPropertyAccessExpression(expression)) return calledName(expression.expression);
  if (ts.isCallExpression(expression)) return calledName(expression.expression);
  return "";
}

function testTitles(root: string): Record<CriticalJourneyLevel, string[]> {
  const titles: Record<CriticalJourneyLevel, string[]> = { unit: [], integration: [], a11y: [], e2e: [] };
  for (const file of walk(join(root, "tests"), (name) => name.endsWith(".test.ts"))) {
    const level = levelFor(file, root);
    if (!level) continue;
    const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node)) {
        const name = calledName(node.expression);
        const first = node.arguments[0];
        if ((name === "it" || name === "test") && first && ts.isStringLiteralLike(first)) titles[level].push(first.text);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return titles;
}

function requirementNames(root: string): string[] {
  const names = new Set<string>();
  const readSpecs = (specsDir: string, capabilityPrefix = ""): void => {
    if (!existsSync(specsDir)) return;
    for (const capability of readdirSync(specsDir)) {
      const spec = join(specsDir, capability, "spec.md");
      if (!existsSync(spec)) continue;
      const content = readFileSync(spec, "utf8");
      for (const match of content.matchAll(/^### Requirement: (.+)$/gm)) {
        names.add(`${capabilityPrefix || capability}/${match[1]!.trim()}`);
      }
    }
  };
  readSpecs(join(root, "openspec/specs"));
  const changesDir = join(root, "openspec/changes");
  if (existsSync(changesDir)) {
    for (const change of readdirSync(changesDir)) {
      if (change !== "archive") readSpecs(join(changesDir, change, "specs"));
    }
  }
  return [...names];
}

export function inspectCriticalJourneyRepository(root: string, requireE2E = false): string[] {
  const matrix = JSON.parse(readFileSync(join(root, "tests/critical-journeys.json"), "utf8")) as CriticalJourneyMatrix;
  return inspectCriticalJourneyMatrix(matrix, {
    canonicalTitles: CRITICAL_JOURNEY_TITLES,
    available: testTitles(root),
    requirements: requirementNames(root),
    requireE2E,
  });
}
