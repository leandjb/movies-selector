import ts from "typescript";

export interface AaaViolation {
  title: string;
  line: number;
  reason: string;
}

const TEST_CALLEES = new Set(["it", "test"]);

function isTestCall(node: ts.CallExpression): boolean {
  const callee = node.expression;
  if (ts.isIdentifier(callee)) return TEST_CALLEES.has(callee.text);
  if (ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression)) {
    return TEST_CALLEES.has(callee.expression.text);
  }
  return false;
}

function phaseLines(body: string): Record<"Arrange" | "Act" | "Assert", number> {
  const lines = body.split("\n");
  const find = (phase: string) => lines.findIndex((l) => new RegExp(`^\\s*//\\s*${phase}\\b`).test(l));
  return { Arrange: find("Arrange"), Act: find("Act"), Assert: find("Assert") };
}

function hasCodeBefore(lines: string[], end: number): boolean {
  return lines.slice(0, end).some((l) => {
    const t = l.trim();
    return t !== "" && !t.startsWith("//") && t !== "{";
  });
}

/** Checks every `it`/`test` body in `source` for ordered Arrange/Act/Assert comments. */
export function checkAaa(source: string, fileName = "test.ts"): AaaViolation[] {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const violations: AaaViolation[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && isTestCall(node)) {
      const [titleArg, fn] = node.arguments;
      if (titleArg && fn && (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) && ts.isBlock(fn.body)) {
        const title = ts.isStringLiteralLike(titleArg) ? titleArg.text : titleArg.getText(file);
        const line = file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
        const body = fn.body.getText(file).slice(1, -1);
        const lines = body.split("\n");
        const p = phaseLines(body);
        const report = (reason: string) => violations.push({ title, line, reason });
        if (p.Act < 0) report("missing // Act");
        if (p.Assert < 0) report("missing // Assert");
        if (p.Act >= 0 && p.Assert >= 0 && p.Act > p.Assert) report("// Act must come before // Assert");
        if (p.Arrange >= 0 && p.Act >= 0 && p.Arrange > p.Act) report("// Arrange must come before // Act");
        if (p.Arrange < 0 && p.Act >= 0 && hasCodeBefore(lines, p.Act)) {
          report("missing // Arrange (code precedes // Act)");
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return violations;
}
