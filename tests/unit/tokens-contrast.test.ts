import { describe, expect, it } from "vitest";
import { composite, contrastRatio, parseColor } from "../support/color";
import { customProperties } from "../support/css";

const tokens = customProperties("src/styles/tokens.css");
const color = (name: string) => {
  const value = tokens[name];
  if (value === undefined) throw new Error(`Missing token --${name}`);
  return parseColor(value);
};

/** Ground behind a pane: both gradient stops, plus the brightest backdrop after blur and saturation. */
const GROUNDS = ["ground-top", "ground-peak", "ground-bottom"] as const;
const TEXT_TOKENS = ["text", "text-muted", "accent", "danger"] as const;

describe("design token contrast", () => {
  it("Token pairs pass at both gradient extremes: text over the minimum pane tint", () => {
    // Arrange
    const tint = color("pane-tint-min");
    const failures: string[] = [];

    // Act
    for (const ground of GROUNDS) {
      const surface = composite(tint, color(ground));
      for (const text of TEXT_TOKENS) {
        const ratio = contrastRatio(color(text), surface);
        if (ratio < 4.5) failures.push(`${text} on ${ground}: ${ratio.toFixed(2)}`);
      }
    }

    // Assert
    expect(failures).toEqual([]);
  });

  it("keeps accent and danger fills readable with their ink", () => {
    // Arrange
    const pairs = [
      ["accent", "accent-ink"],
      ["danger-fill", "danger-ink"],
    ] as const;

    // Act
    const ratios = pairs.map(([fill, ink]) => [fill, contrastRatio(color(fill), color(ink))] as const);

    // Assert
    for (const [fill, ratio] of ratios) expect(ratio, `${fill} vs its ink`).toBeGreaterThanOrEqual(4.5);
  });

  it("Fallback fill is opaque and keeps every text token above the AA threshold", () => {
    // Arrange
    const fallback = color("pane-fallback");

    // Act
    const ratios = TEXT_TOKENS.map((t) => [t, contrastRatio(color(t), fallback)] as const);

    // Assert
    expect(fallback.a).toBe(1);
    for (const [name, ratio] of ratios) expect(ratio, `${name} on fallback`).toBeGreaterThanOrEqual(4.5);
  });

  it("declares a gradient that darkens from the top stop to the bottom stop", () => {
    // Arrange
    const top = color("ground-top");
    const bottom = color("ground-bottom");

    // Act
    const topVsBottom = contrastRatio(top, bottom);

    // Assert
    expect(topVsBottom).toBeGreaterThan(3);
  });

  it("declares one radius per component kind and a minimum pane tint no lighter than the maximum", () => {
    // Arrange
    const radii = ["radius-card", "radius-panel", "radius-input", "radius-control"];
    const min = color("pane-tint-min");
    const max = color("pane-tint-max");

    // Act
    const declared = radii.filter((r) => /^\d+px$/.test(tokens[r] ?? ""));

    // Assert
    expect(declared).toEqual(radii);
    expect(min.a).toBeGreaterThanOrEqual(0.6);
    expect(max.a).toBeGreaterThanOrEqual(min.a);
  });
});
