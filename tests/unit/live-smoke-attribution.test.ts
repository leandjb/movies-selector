import { describe, expect, it } from "vitest";
import { FETCH_RECORDER_SOURCE, LiveJourney } from "../e2e-live/attribution";

interface FakeWindow {
  fetch: (input: string, init?: { method?: string }) => Promise<{ ok: boolean; status: number }>;
  __liveSmokeRequests?: string[];
}

function recorderWindow(
  fetch: FakeWindow["fetch"],
): FakeWindow {
  const fakeWindow: FakeWindow = { fetch };
  new Function("window", FETCH_RECORDER_SOURCE)(fakeWindow);
  return fakeWindow;
}

describe("live smoke failure attribution", () => {
  it("Failed journey names its cause: journey, engine, and request status", async () => {
    // Arrange
    const journey = new LiveJourney("Core journeys", "firefox");
    journey.watch(async () => ["429 GET https://api.github.com/gists/abc"]);

    // Act
    const failure = await journey
      .run(async () => {
        throw new Error("Timed out waiting for #toast to include Imported.");
      })
      .catch((error: Error) => error);

    // Assert
    expect(failure).toBeInstanceOf(Error);
    expect((failure as Error).message).toContain("Core journeys");
    expect((failure as Error).message).toContain("firefox");
    expect((failure as Error).message).toContain("Timed out waiting for #toast");
    expect((failure as Error).message).toContain("429 GET https://api.github.com/gists/abc");
  });

  it("Failed journey keeps the status from the underlying error without a page", async () => {
    // Arrange
    const journey = new LiveJourney("Live Gist expectations", "webkit");

    // Act
    const failure = await journey
      .run(async () => {
        throw new Error("GitHub Gist request failed with 403.");
      })
      .catch((error: Error) => error);

    // Assert
    expect((failure as Error).message).toContain("Live Gist expectations");
    expect((failure as Error).message).toContain("webkit");
    expect((failure as Error).message).toContain("403");
  });

  it("Failed journey is still reported when the request log cannot be read", async () => {
    // Arrange
    const journey = new LiveJourney("Core journeys", "chromium79");
    journey.watch(async () => {
      throw new Error("Target closed.");
    });

    // Act
    const failure = await journey
      .run(async () => {
        throw new Error("boom");
      })
      .catch((error: Error) => error);

    // Assert
    expect((failure as Error).message).toContain("Core journeys");
    expect((failure as Error).message).toContain("chromium79");
    expect((failure as Error).message).toContain("boom");
  });

  it("Passing journeys return their result unchanged", async () => {
    // Arrange
    const journey = new LiveJourney("Core journeys", "chromium");

    // Act
    const result = await journey.run(async () => 42);

    // Assert
    expect(result).toBe(42);
  });

  it("Recorder logs failed and rejected requests with their status", async () => {
    // Arrange
    const fakeWindow = recorderWindow(async (input) => {
      if (input.includes("down")) throw new TypeError("Failed to fetch");
      return { ok: input.includes("fine"), status: input.includes("fine") ? 200 : 503 };
    });

    // Act
    await fakeWindow.fetch("https://example.test/fine");
    await fakeWindow.fetch("https://example.test/bad", { method: "POST" });
    await fakeWindow.fetch("https://example.test/down").catch(() => undefined);

    // Assert
    expect(fakeWindow.__liveSmokeRequests).toEqual([
      "503 POST https://example.test/bad",
      "network error GET https://example.test/down",
    ]);
  });
});
