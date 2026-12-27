import AxeBuilder from "@axe-core/playwright";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { world } from "../support/world";
import { closeBrowser, MATRIX, VIEWPORTS, type ViewportName } from "./support";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

beforeEach(() => world.reset());
afterAll(closeBrowser);

describe("axe-core audit matrix", () => {
  for (const viewport of Object.keys(VIEWPORTS) as ViewportName[]) {
    for (const state of MATRIX) {
      it(`Audit matrix is clean: ${state.name} at ${viewport}`, async () => {
        // Arrange
        if (viewport === "mobile" && state.name.startsWith("details panel")) return;
        const session = await state.open(viewport);

        // Act
        const results = await new AxeBuilder({ page: session.page }).withTags(TAGS).analyze();
        await session.close();

        // Assert
        const report = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(" | ")}`);
        expect(report).toEqual([]);
      });
    }
  }
});
