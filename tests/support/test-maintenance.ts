import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { walk } from "./files";

export function aaaViolations(root: string): string[] {
  const violations: string[] = [];
  for (const file of walk(join(root, "tests"), (name) => name.endsWith(".test.ts"))) {
    const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node)) {
        const callee = node.expression;
        const name = ts.isIdentifier(callee)
          ? callee.text
          : ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression)
            ? callee.expression.text
            : "";
        const title = node.arguments[0] && ts.isStringLiteralLike(node.arguments[0]) ? node.arguments[0].text : "<dynamic>";
        const body = node.arguments[1];
        if ((name === "it" || name === "test") && body && (ts.isArrowFunction(body) || ts.isFunctionExpression(body)) && ts.isBlock(body.body)) {
          const text = body.body.getText(source);
          const arrange = text.indexOf("// Arrange");
          const act = text.indexOf("// Act");
          const assert = text.indexOf("// Assert");
          if (arrange < 0 || act < 0 || assert < 0 || !(arrange < act && act < assert)) {
            const line = source.getLineAndCharacterOfPosition(body.body.getStart(source)).line + 1;
            violations.push(`${relative(root, file)}:${line}: ${title}`);
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return violations.sort();
}
