import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./files";

/** Custom properties declared in a CSS file (`--name: value;`), keyed without the leading dashes. */
export function customProperties(cssPath: string): Record<string, string> {
  const css = readFileSync(join(ROOT, cssPath), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const props: Record<string, string> = {};
  for (const m of css.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) props[m[1]!] = m[2]!.trim();
  return props;
}
