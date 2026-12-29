import { describe, expect, it } from "vitest";
import { normalizeRemoteKey } from "../../src/scripts/remote-key";

describe("remote key normalization", () => {
  it("preserves supported standardized dialog keys", () => {
    // Arrange
    const keys = ["Enter", "ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown", "Escape", "Back"];

    // Act
    const normalized = keys.map((key) => normalizeRemoteKey({ key, keyCode: 0 }));

    // Assert
    expect(normalized).toEqual(keys);
  });

  it("maps numeric LG WebOS dialog keys to standardized keys", () => {
    // Arrange
    const keys = [
      [13, "Enter"],
      [37, "ArrowLeft"],
      [38, "ArrowUp"],
      [39, "ArrowRight"],
      [40, "ArrowDown"],
      [461, "Back"],
    ] as const;

    // Act
    const normalized = keys.map(([keyCode]) => normalizeRemoteKey({ key: "Unidentified", keyCode }));

    // Assert
    expect(normalized).toEqual(keys.map(([, key]) => key));
  });

  it("normalizes browser Back aliases from trusted CDP events", () => {
    // Arrange
    const keys = ["GoBack", "BrowserBack"];

    // Act
    const normalized = keys.map((key) => normalizeRemoteKey({ key, keyCode: 0 }));

    // Assert
    expect(normalized).toEqual(["Back", "Back"]);
  });
});
