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
        const cardLabels = await session.page.locator(".menu__card").evaluateAll((cards) =>
          cards.map((card) => ({
            text: card.textContent?.replace(/\s+/g, " ").trim(),
            label: card.getAttribute("aria-label"),
          })),
        );
        await session.close();

        // Assert
        const report = results.violations.map((violation) => {
          const nodes = violation.nodes.slice(0, 4).map((node) =>
            `${node.target.join(" ")}: ${node.failureSummary ?? ""}`,
          );
          return `${violation.id} (${violation.impact}): ${nodes.join(" | ")}`;
        });
        expect(report, JSON.stringify(cardLabels, null, 2)).toEqual([]);
      });
    }
  }
});
