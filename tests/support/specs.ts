import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { walk } from "./files";

export interface Requirement {
  name: string;
  scenarios: string[];
}

export interface Delta {
  added: Requirement[];
  modified: Requirement[];
  removed: string[];
}

const REQ = /^###\s+Requirement:\s*(.+?)\s*$/;
const SCENARIO = /^####\s+Scenario:\s*(.+?)\s*$/;
const SECTION = /^##\s+(ADDED|MODIFIED|REMOVED|RENAMED)\s+Requirements\s*$/;

function parseRequirements(lines: string[]): Requirement[] {
  const reqs: Requirement[] = [];
  for (const line of lines) {
    const r = REQ.exec(line);
    if (r) reqs.push({ name: r[1]!, scenarios: [] });
    const s = SCENARIO.exec(line);
    if (s && reqs.length > 0) reqs[reqs.length - 1]!.scenarios.push(s[1]!);
  }
  return reqs;
}

/** Parses a main spec: requirements with their scenario names. */
export function parseSpec(markdown: string): Requirement[] {
  return parseRequirements(markdown.split("\n"));
}

/** Parses a delta spec into its ADDED, MODIFIED and REMOVED requirement groups. */
export function parseDelta(markdown: string): Delta {
  const groups: Record<string, string[]> = { ADDED: [], MODIFIED: [], REMOVED: [], RENAMED: [] };
  let current: string | undefined;
  for (const line of markdown.split("\n")) {
    const section = SECTION.exec(line);
    if (section) current = section[1]!;
    else if (/^##\s/.test(line)) current = undefined;
    else if (current) groups[current]!.push(line);
  }
  return {
    added: parseRequirements(groups.ADDED!),
    modified: parseRequirements(groups.MODIFIED!),
    removed: parseRequirements(groups.REMOVED!).map((r) => r.name),
  };
}

/** Applies a delta to a capability's requirement list (ADDED appends, MODIFIED replaces, REMOVED deletes). */
export function applyDelta(base: Requirement[], delta: Delta): Requirement[] {
  const byName = new Map(base.map((r) => [r.name, r]));
  for (const name of delta.removed) byName.delete(name);
  for (const r of delta.modified) byName.set(r.name, r);
  for (const r of delta.added) byName.set(r.name, r);
  return [...byName.values()];
}

function capabilities(dir: string): string[] {
  return existsSync(dir) ? readdirSync(dir).filter((n) => existsSync(join(dir, n, "spec.md"))) : [];
}

function changeIsComplete(changeDir: string): boolean {
  const tasksPath = join(changeDir, "tasks.md");
  if (!existsSync(tasksPath)) return false;

  let sawTask = false;
  for (const line of readFileSync(tasksPath, "utf8").split(/\r?\n/)) {
    const checkbox = /^\s*- \[([ xX])\]/.exec(line);
    if (!checkbox) continue;
    sawTask = true;
    if (checkbox[1]!.toLowerCase() !== "x") return false;
  }
  return sawTask;
}

/** Every scenario name in force: main specs merged with completed active change deltas. */
export function collectScenarios(root: string): string[] {
  const state = new Map<string, Requirement[]>();
  const specsDir = join(root, "openspec/specs");
  for (const cap of capabilities(specsDir)) {
    state.set(cap, parseSpec(readFileSync(join(specsDir, cap, "spec.md"), "utf8")));
  }
  const changesDir = join(root, "openspec/changes");
  const changes = existsSync(changesDir)
    ? readdirSync(changesDir).filter((n) => n !== "archive" && existsSync(join(changesDir, n, "specs")))
    : [];
  for (const change of changes.sort()) {
    const changeDir = join(changesDir, change);
    if (!changeIsComplete(changeDir)) continue;
    const deltaDir = join(changeDir, "specs");
    for (const cap of capabilities(deltaDir)) {
      const delta = parseDelta(readFileSync(join(deltaDir, cap, "spec.md"), "utf8"));
      state.set(cap, applyDelta(state.get(cap) ?? [], delta));
    }
  }
  return [...new Set([...state.values()].flatMap((reqs) => reqs.flatMap((r) => r.scenarios)))];
}

/** Static `it`/`test` titles found in every `*.test.ts` file under `tests/`. */
export function collectTestTitles(root: string): string[] {
  const titles: string[] = [];
  for (const file of walk(join(root, "tests"), (n) => n.endsWith(".test.ts"))) {
    const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node)) {
        let callee = node.expression;
        while (ts.isCallExpression(callee)) callee = callee.expression;
        const name = ts.isIdentifier(callee)
          ? callee.text
          : ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression)
            ? callee.expression.text
            : "";
        const arg = node.arguments[0];
        if (name === "it" || name === "test") {
          if (arg && ts.isStringLiteralLike(arg)) titles.push(arg.text);
          // Template titles keep their static text; substitutions become a placeholder.
          else if (arg && ts.isTemplateExpression(arg)) {
            titles.push(arg.head.text + arg.templateSpans.map((span) => `\${}${span.literal.text}`).join(""));
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return titles;
}

/** Scenarios whose exact name appears in no test title. */
export function uncoveredScenarios(scenarios: string[], titles: string[]): string[] {
  return scenarios.filter((s) => !titles.some((t) => t.includes(s)));
}
