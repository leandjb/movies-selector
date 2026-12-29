import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { EngineFallbacks } from "../../src/scripts/engine-fallbacks";

describe("engine fallbacks", () => {
  it("marks unsupported focus-visible documents with the floor fallback", () => {
    // Arrange
    const { document } = new JSDOM("<!doctype html><html><body></body></html>").window;
    Object.defineProperty(document, "querySelector", {
      value: (selector: string) => {
        if (selector === ":focus-visible") throw new Error("Unsupported selector");
        return null;
      },
    });
    const fallbacks = new EngineFallbacks(document);

    // Act
    fallbacks.detect();

    // Assert
    expect(document.documentElement.hasAttribute("data-focus-fallback")).toBe(true);
  });

  it("leaves supported focus-visible documents unmarked", () => {
    // Arrange
    const { document } = new JSDOM("<!doctype html><html><body></body></html>").window;
    Object.defineProperty(document, "querySelector", {
      value: (selector: string) => (selector === ":focus-visible" ? null : document.body),
    });
    const fallbacks = new EngineFallbacks(document);

    // Act
    fallbacks.detect();

    // Assert
    expect(document.documentElement.hasAttribute("data-focus-fallback")).toBe(false);
  });

  it("marks documents whose injected flex-gap probe reports unsupported", () => {
    // Arrange
    const { document } = new JSDOM("<!doctype html><html><body></body></html>").window;
    const fallbacks = new EngineFallbacks(document, () => false);

    // Act
    fallbacks.detect();

    // Assert
    expect(document.documentElement.hasAttribute("data-flex-gap-fallback")).toBe(true);
  });

  it("leaves documents whose injected flex-gap probe reports supported unmarked", () => {
    // Arrange
    const { document } = new JSDOM("<!doctype html><html><body></body></html>").window;
    const fallbacks = new EngineFallbacks(document, () => true);

    // Act
    fallbacks.detect();

    // Assert
    expect(document.documentElement.hasAttribute("data-flex-gap-fallback")).toBe(false);
  });
});
