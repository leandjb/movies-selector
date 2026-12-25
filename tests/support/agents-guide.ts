import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./files";

export const GUIDE_PATH = join(ROOT, "AGENTS.md");

export const MANDATORY_HEADINGS = [
  "Project",
  "Reference Files",
  "Normative Language",
  "Test-Driven Development",
  "Design System",
  "OpenSpec Workflow",
  "Commands",
  "Security",
];

export const readGuide = (): string => (existsSync(GUIDE_PATH) ? readFileSync(GUIDE_PATH, "utf8") : "");

export const listHeadings = (markdown: string): string[] =>
  markdown
    .split("\n")
    .filter((line) => /^## /.test(line))
    .map((line) => line.replace(/^## /, "").trim());

export function getSection(markdown: string, heading: string): string {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => line.trim() === `## ${heading}`);
  if (start === -1) return "";
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^## /.test(line));
  return (end === -1 ? rest : rest.slice(0, end)).join("\n");
}

/** Backticked paths on the bullet lines of a section. */
export const listReferencedPaths = (section: string): string[] =>
  section
    .split("\n")
    .filter((line) => /^\s*[-*] /.test(line))
    .map((line) => line.match(/`([^`]+)`/))
    .filter((match): match is RegExpMatchArray => match !== null)
    .map((match) => match[1]!);

export const missingHeadings = (markdown: string): string[] => {
  const headings = listHeadings(markdown);
  return MANDATORY_HEADINGS.filter((heading) => !headings.includes(heading));
};

export const brokenReferences = (markdown: string, root = ROOT): string[] =>
  listReferencedPaths(getSection(markdown, "Reference Files")).filter((p) => !existsSync(join(root, p)));
