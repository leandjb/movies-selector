import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "@babel/parser";
import { transform } from "lightningcss";
import { describe, expect, inject, it } from "vitest";
import { ENGINE_BASELINE } from "../support/engine-baseline";
import { ROOT, walk } from "../support/files";

interface AstNode {
  type: string;
  operator?: string;
  name?: string;
  value?: string;
  computed?: boolean;
  [key: string]: unknown;
}

interface CssRule {
  selector: string;
  declarations: string;
}

function builtFiles(extension: "js" | "css"): string[] {
  return walk(inject("builtSite"), (name) => name.endsWith(`.${extension}`));
}

function nodes(root: AstNode, visit: (node: AstNode) => void): void {
  const pending = [root];
  while (pending.length > 0) {
    const node = pending.pop()!;
    visit(node);
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) pending.push(...value.filter((item): item is AstNode => isNode(item)));
      else if (isNode(value)) pending.push(value);
    }
  }
}

function isNode(value: unknown): value is AstNode {
  return typeof value === "object" && value !== null && typeof (value as { type?: unknown }).type === "string";
}

function syntaxFindings(source: string): string[] {
  const ast = parse(source, {
    sourceType: "unambiguous",
    plugins: ["typescript", "classPrivateMethods", "classProperties", "topLevelAwait"],
  });
  const findings: string[] = [];
  const prohibitedNodes = new Set<string>(ENGINE_BASELINE.syntax.nodeTypes);
  const prohibitedOperators = new Set<string>(ENGINE_BASELINE.syntax.operators);

  nodes(ast as unknown as AstNode, (node) => {
    if (prohibitedNodes.has(node.type)) findings.push(node.type);
    if (node.type === "LogicalExpression" && node.operator && prohibitedOperators.has(node.operator)) {
      findings.push(node.operator);
    }
    if (node.type === "AssignmentExpression" && node.operator && prohibitedOperators.has(node.operator)) {
      findings.push(node.operator);
    }
  });

  return [...new Set(findings)].sort();
}

function topLevelAwaitFindings(source: string): string[] {
  const ast = parse(source, { sourceType: "module", plugins: ["topLevelAwait"] });
  const body = (ast as unknown as { program: { body: AstNode[] } }).program.body;
  const pending = [...body];
  const functionTypes = new Set([
    "FunctionDeclaration",
    "FunctionExpression",
    "ArrowFunctionExpression",
    "ClassMethod",
    "ObjectMethod",
  ]);
  while (pending.length > 0) {
    const node = pending.pop()!;
    if (node.type === "AwaitExpression") return ["top-level await"];
    if (functionTypes.has(node.type)) continue;
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) pending.push(...value.filter((item): item is AstNode => isNode(item)));
      else if (isNode(value)) pending.push(value);
    }
  }
  return [];
}

function runtimeApiFindings(source: string): string[] {
  const ast = parse(source, { sourceType: "unambiguous", plugins: ["typescript", "optionalChaining", "classPrivateMethods"] });
  const prohibited = new Set<string>(ENGINE_BASELINE.runtimeApis.map(({ member }) => member));
  const findings: string[] = [];

  nodes(ast as unknown as AstNode, (node) => {
    if (node.type !== "CallExpression" && node.type !== "OptionalCallExpression") return;
    const callee = node.callee;
    if (!isNode(callee)) return;
    let member: string | undefined;
    if (callee.type === "MemberExpression" || callee.type === "OptionalMemberExpression") {
      const property = callee.property;
      if (isNode(property) && property.type === "Identifier") member = property.name;
      if (isNode(property) && (property.type === "StringLiteral" || property.type === "NumericLiteral")) member = property.value;
    } else if (callee.type === "Identifier") {
      member = callee.name;
    }
    if (member && prohibited.has(member)) findings.push(member);
  });

  return [...new Set(findings)].sort();
}

function parsedCss(source: string, filename = "fixture.css"): string {
  transform({ filename, code: Buffer.from(source), minify: false });
  return source;
}

function cssRules(source: string, filename = "fixture.css"): CssRule[] {
  const css = parsedCss(source, filename);
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({
    selector: match[1]!.replace(/\s+/g, " ").trim(),
    declarations: match[2]!,
  }));
}

function hasDeclaration(rule: CssRule, property: string): boolean {
  return new RegExp(`(?:^|;)\\s*${property}\\s*:`).test(rule.declarations);
}

function unsupportedInset(source: string, filename = "fixture.css"): string[] {
  return cssRules(source, filename)
    .filter((rule) => hasDeclaration(rule, "inset"))
    .map((rule) => rule.selector);
}

function unsupportedFlexGaps(source: string, filename = "fixture.css"): string[] {
  const rules = cssRules(source, filename);
  const fallbackRules = rules.filter((rule) => rule.selector.includes("[data-flex-gap-fallback]"));
  return rules
    .filter(
      (rule) =>
        /(?:^|;)\s*display\s*:\s*(?:inline-)?flex(?:;|$)/.test(rule.declarations) &&
        ["gap", "row-gap", "column-gap"].some((property) => hasDeclaration(rule, property)),
    )
    .filter(
      (rule) =>
        !rule.selector
          .split(",")
          .map((selector) => selector.trim())
          .every((selector) => fallbackRules.some((fallback) => fallback.selector.includes(selector))),
    )
    .map((rule) => rule.selector);
}

function unsupportedAspectRatios(source: string, filename = "fixture.css"): string[] {
  const css = parsedCss(source, filename).replace(/\s+/g, "").toLowerCase();
  const rules = cssRules(source, filename);
  const missing: string[] = [];
  if (!css.includes("@supportsnot(aspect-ratio:1/1)")) missing.push("@supports fallback");
  if (!rules.some((rule) => rule.selector === ".winner-hero__poster" && hasValue(rule, "height", "144px"))) {
    missing.push("winner poster height");
  }
  if (!rules.some((rule) => rule.selector === ".winner-row__thumb" && hasValue(rule, "height", "3.6rem"))) {
    missing.push("winner thumbnail height");
  }
  if (!rules.some((rule) => rule.selector === ".menu__poster-wrap" && hasValue(rule, "padding-top", "150%"))) {
    missing.push("poster ratio");
  }
  if (!rules.some((rule) => rule.selector === ".menu__poster-wrap" && hasValue(rule, "padding-top", "43.75%"))) {
    missing.push("mobile poster ratio");
  }
  return missing;
}

function hasValue(rule: CssRule, property: string, value: string): boolean {
  return new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*${value.replaceAll(".", "\\.")}\\s*(?:;|$)`).test(rule.declarations);
}

describe("Chromium 79 engine baseline", () => {
  it("Built bundle contains no post-79 syntax", () => {
    // Arrange
    const files = builtFiles("js");
    const badFixture = "const optional = input?.value; const fallback = input ?? 'none';";

    // Act
    const shippedFindings = files.flatMap((file) =>
      [...syntaxFindings(readFileSync(file, "utf8")), ...topLevelAwaitFindings(readFileSync(file, "utf8"))].map(
        (finding) => `${file}: ${finding}`,
      ),
    );
    const rejectedFixture = syntaxFindings(badFixture);

    // Assert
    expect(shippedFindings).toEqual([]);
    expect(rejectedFixture).toEqual(expect.arrayContaining(["OptionalMemberExpression", "??"]));
  });

  it("Source syntax is lowered by the build", () => {
    // Arrange
    const sourceFiles = walk(join(ROOT, "src"), (name) => name.endsWith(".ts"));

    // Act
    const sourceSyntax = sourceFiles.flatMap((file) => syntaxFindings(readFileSync(file, "utf8")));
    const shippedSyntax = builtFiles("js").flatMap((file) => syntaxFindings(readFileSync(file, "utf8")));

    // Assert
    expect(sourceSyntax).toEqual(expect.arrayContaining(["OptionalMemberExpression", "??"]));
    expect(shippedSyntax).toEqual([]);
  });

  it("Shipped code avoids post-79 APIs", () => {
    // Arrange
    const files = builtFiles("js");

    // Act
    const findings = files.flatMap((file) => runtimeApiFindings(readFileSync(file, "utf8")).map((finding) => `${file}: ${finding}`));

    // Assert
    expect(findings).toEqual([]);
  });

  it("A prohibited API is reintroduced", () => {
    // Arrange
    const arrayFixture = "list.at(-1);";
    const elementFixture = "parent.replaceChildren(node);";

    // Act
    const arrayFinding = runtimeApiFindings(arrayFixture);
    const elementFinding = runtimeApiFindings(elementFixture);

    // Assert
    expect(arrayFinding).toContain("at");
    expect(elementFinding).toContain("replaceChildren");
  });

  it("Placement does not rely on inset", () => {
    // Arrange
    const files = builtFiles("css");

    // Act
    const findings = files.flatMap((file) => unsupportedInset(readFileSync(file, "utf8"), file).map((selector) => `${file}: ${selector}`));
    const fixtureFindings = unsupportedInset(".sample { position: fixed; inset: 0; }");

    // Assert
    expect(findings).toEqual([]);
    expect(fixtureFindings).toEqual([".sample"]);
  });

  it("Flex spacing does not rely on flex gap", () => {
    // Arrange
    const files = builtFiles("css");

    // Act
    const findings = files.flatMap((file) =>
      unsupportedFlexGaps(readFileSync(file, "utf8"), file).map((selector) => `${file}: ${selector}`),
    );
    const fixtureFindings = unsupportedFlexGaps(".sample { display: flex; gap: 1rem; }");

    // Assert
    expect(findings).toEqual([]);
    expect(fixtureFindings).toEqual([".sample"]);
  });

  it("Focus indicator applies without focus-visible support", () => {
    // Arrange
    const rules = builtFiles("css").flatMap((file) => cssRules(readFileSync(file, "utf8"), file));

    // Act
    const modern = rules.find((rule) => rule.selector === "html :focus-visible");
    const fallback = rules.find((rule) => rule.selector === "html[data-focus-fallback] :focus");
    const normalize = (declarations: string | undefined) => declarations?.replace(/\s+/g, "") ?? "";

    // Assert
    expect(modern).toBeDefined();
    expect(fallback).toBeDefined();
    expect(normalize(fallback?.declarations)).toBe(normalize(modern?.declarations));
  });

  it("Media boxes keep their ratio without aspect-ratio", () => {
    // Arrange
    const files = builtFiles("css");

    // Act
    const findings = files.flatMap((file) => unsupportedAspectRatios(readFileSync(file, "utf8"), file));
    const fixtureFindings = unsupportedAspectRatios(".sample { aspect-ratio: 2 / 3; }");

    // Assert
    expect(findings).toEqual([]);
    expect(fixtureFindings).not.toEqual([]);
  });
});
