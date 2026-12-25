import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { composite, hue, parseColor } from "../support/color";
import { customProperties } from "../support/css";
import { ROOT } from "../support/files";

const tokens = customProperties("src/styles/tokens.css");
const glassCss = readFileSync(join(ROOT, "src/styles/glass.css"), "utf8");

describe("liquid-glass tokens", () => {
  it("Panes are translucent: every pane tint stop has an alpha of at most 0.5", () => {
    // Arrange
    const stops = Object.entries(tokens).filter(([name]) => /^pane-tint-/.test(name));

    // Act
    const alphas = stops.map(([name, value]) => [name, parseColor(value).a] as const);

    // Assert
    expect(alphas.length).toBeGreaterThanOrEqual(2);
    for (const [name, alpha] of alphas) expect(alpha, name).toBeLessThanOrEqual(0.5);
  });

  it("blurs at least 16px and dims what is behind a pane", () => {
    // Arrange
    const blur = Number(/^(\d+(?:\.\d+)?)px$/.exec(tokens["pane-blur"] ?? "")?.[1]);
    const brightness = Number(tokens["pane-brightness"]);

    // Act
    const filter = /--pane-backdrop:\s*([^;]+);/.exec(glassCss)?.[1] ?? "";

    // Assert
    expect(blur).toBeGreaterThanOrEqual(16);
    expect(brightness).toBeGreaterThan(0.4);
    expect(brightness).toBeLessThan(1);
    expect(filter).toMatch(/blur\(var\(--pane-blur\)\)/);
    expect(filter).toMatch(/saturate\(var\(--pane-saturate\)\)/);
    expect(filter).toMatch(/brightness\(var\(--pane-brightness\)\)/);
  });

  it("declares ambient glow tokens in the orange hue range that lighten the ground", () => {
    // Arrange
    const glows = Object.entries(tokens).filter(([name]) => name.startsWith("ground-glow-"));
    const top = parseColor(tokens["ground-top"]!);

    // Act
    const measured = glows.map(([name, value]) => {
      const glow = parseColor(value);
      const lit = composite(glow, top);
      return { name, alpha: glow.a, hue: hue(glow), litHue: hue(lit) };
    });

    // Assert
    expect(measured.length).toBeGreaterThanOrEqual(3);
    for (const g of measured) {
      expect(g.hue, `${g.name} hue`).toBeGreaterThanOrEqual(15);
      expect(g.hue, `${g.name} hue`).toBeLessThanOrEqual(40);
      expect(g.litHue, `${g.name} lit hue`).toBeGreaterThanOrEqual(15);
      expect(g.litHue, `${g.name} lit hue`).toBeLessThanOrEqual(40);
      expect(g.alpha, `${g.name} alpha`).toBeGreaterThan(0);
    }
  });

  it("layers the ambient glows over the vertical gradient on the ground", () => {
    // Arrange
    const ground = /body::before\s*{([^}]*)}/.exec(glassCss)?.[1] ?? "";

    // Act
    const glowLayers = ground.match(/radial-gradient\(/g)?.length ?? 0;

    // Assert
    expect(glowLayers).toBeGreaterThanOrEqual(3);
    expect(ground).toMatch(/linear-gradient\(180deg/);
    expect(ground).toMatch(/--ground-glow-/);
  });

  it("draws the sheen as a gradient layer of the pane background, with no second backdrop filter", () => {
    // Arrange
    const sheen = tokens["pane-sheen"] ?? "";
    const paneRule = /\.glass,[^{]*{([^}]*)}/.exec(glassCss)?.[1] ?? "";

    // Act
    const backdropFilters = paneRule.match(/(?<!-webkit-)backdrop-filter\s*:/g)?.length ?? 0;

    // Assert
    expect(sheen).toMatch(/^linear-gradient\(135deg/);
    expect(glassCss).toMatch(/--pane-layers:\s*var\(--pane-sheen\),\s*var\(--pane-bg\)/);
    expect(paneRule).toMatch(/background:\s*var\(--pane-layers\)/);
    expect(backdropFilters).toBe(1);
  });
});
