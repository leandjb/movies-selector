import { describe, expect, it } from "vitest";
import { assertProjectContainer } from "../support/container";

describe("project container guard", () => {
  it("throws when the project container marker is absent", () => {
    // Arrange
    const environment = {};

    // Act
    const check = () => assertProjectContainer("e2e", environment);

    // Assert
    expect(check).toThrow();
  });

  it("names the service-specific Compose command", () => {
    // Arrange
    const environment = {};

    // Act
    const checks = [
      () => assertProjectContainer("browser-test", environment),
      () => assertProjectContainer("e2e", environment),
      () => assertProjectContainer("e2e-live", environment),
      () => assertProjectContainer("e2e-record", environment),
    ];

    // Assert
    const messages = checks.map((check) => {
      try {
        check();
        return "";
      } catch (error) {
        return (error as Error).message;
      }
    });
    expect(messages).toEqual([
      expect.stringContaining("docker compose run --rm browser-test"),
      expect.stringContaining("docker compose run --rm e2e"),
      expect.stringContaining("docker compose run --rm e2e-live"),
      expect.stringContaining("docker compose run --rm e2e-record"),
    ]);
  });

  it("passes inside a project container", () => {
    // Arrange
    const environment = { SHORTLIST_CONTAINER: "1" };

    // Act
    const check = () => assertProjectContainer("e2e", environment);

    // Assert
    expect(check).not.toThrow();
  });
});
