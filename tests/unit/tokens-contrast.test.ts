import { describe, expect, it } from "vitest";
import { composite, contrastRatio, luminance, parseColor } from "../support/color";
import { customProperties } from "../support/css";

const tokens = customProperties("src/styles/tokens.css");
const color = (name: string) => {
  const value = tokens[name];
  if (value === undefined) throw new Error(`Missing token --${name}`);
  return parseColor(value);
};

/** The backdrop filter dims whatever is behind a pane by this factor (`brightness()`). */
const brightness = Number(tokens["pane-brightness"]);
const dim = (c: ReturnType<typeof parseColor>) => ({ ...c, r: c.r * brightness, g: c.g * brightness, b: c.b * brightness });

/**
 * Backdrops behind a pane, after the pane's backdrop filter: both gradient stops dimmed by the brightness factor,
 * plus the brightest backdrop after blur, saturation and brightness (`ground-peak` already includes the factor).
 */
const BACKDROPS = {
  "ground-top": () => dim(color("ground-top")),
  "ground-peak": () => color("ground-peak"),
  "ground-bottom": () => dim(color("ground-bottom")),
} as const;
const GROUNDS = Object.keys(BACKDROPS) as Array<keyof typeof BACKDROPS>;
const TEXT_TOKENS = ["text", "text-muted", "accent", "danger"] as const;

describe("design token contrast", () => {
  it("Token pairs pass at both gradient extremes: text over the lightest pane tint and the dimmed backdrops", () => {
    // Arrange
    const tint = color("pane-tint-min");
    const failures: string[] = [];
    expect(brightness).toBeGreaterThan(0);

    // Act
    for (const ground of GROUNDS) {
      const surface = composite(tint, BACKDROPS[ground]());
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
    expect(max.a).toBeGreaterThanOrEqual(min.a);
  });

  it("keeps ground-peak at or above every dimmed ground the panes can sit over, glows included", () => {
    // Arrange
    const peak = luminance(color("ground-peak"));
    const glows = Object.keys(tokens).filter((n) => n.startsWith("ground-glow-"));

    // Act
    const brightest = [
      luminance(dim(color("ground-top"))),
      ...glows.map((g) => luminance(dim(composite(color(g), color("ground-top"))))),
    ];

    // Assert
    expect(glows.length).toBeGreaterThanOrEqual(2);
    for (const l of brightest) expect(peak).toBeGreaterThanOrEqual(l);
  });
});
