import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./files";

/** Verbatim legacy `localStorage` payload committed under tests/fixtures/legacy-storage/. */
export function legacyFixture(name: string): string {
  return readFileSync(join(ROOT, "tests/fixtures/legacy-storage", name), "utf8");
}

/** Minimal in-memory `Storage` for unit tests. */
export class MemoryStorage implements Pick<Storage, "getItem" | "setItem" | "removeItem"> {
  readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}
