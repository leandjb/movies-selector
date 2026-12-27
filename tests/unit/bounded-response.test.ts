import { describe, expect, it, vi } from "vitest";
import { BoundedBodyReader } from "../../src/lib/limits";
import { LimitError } from "../../src/lib/limits";

describe("bounded response reader", () => {
  it("rejects a declared Content-Length above the byte ceiling", async () => {
    // Arrange
    const cancel = vi.fn();
    const reader = new BoundedBodyReader(10, "metadata");
    const body = new ReadableStream({
      cancel,
      start(controller) {
        controller.enqueue(new TextEncoder().encode("0123456789"));
        controller.close();
      },
    });
    const response = new Response(body, {
      status: 200,
      headers: { "content-length": "11" },
    });

    // Act
    const result = reader.readText(response).then(
      () => "accepted",
      (error: unknown) => error,
    );

    // Assert
    expect(await result).toBeInstanceOf(LimitError);
  });

  it("rejects streamed bytes that cross the ceiling", async () => {
    // Arrange
    const reader = new BoundedBodyReader(10, "metadata");
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("01234"));
        controller.enqueue(new TextEncoder().encode("56789"));
        controller.enqueue(new TextEncoder().encode("X"));
        controller.close();
      },
    });
    const response = new Response(body);

    // Act
    const result = reader.readText(response).then(
      () => "accepted",
      (error: unknown) => error,
    );

    // Assert
    expect(await result).toBeInstanceOf(LimitError);
  });

  it("accepts a body exactly at the byte boundary", async () => {
    // Arrange
    const reader = new BoundedBodyReader(10, "metadata");
    const response = new Response("0123456789");

    // Act
    const text = await reader.readText(response);

    // Assert
    expect(text).toBe("0123456789");
  });

  it("does not return partial JSON after a stream or read failure", async () => {
    // Arrange
    const reader = new BoundedBodyReader(100, "metadata");
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"partial":'));
        controller.error(new Error("connection lost"));
      },
    });
    const response = new Response(body);

    // Act
    const result = reader.readJson(response).then(
      () => "accepted",
      (error: unknown) => error,
    );

    // Assert
    expect(await result).toBeInstanceOf(Error);
  });

  it("aborts oversized streamed reads", async () => {
    // Arrange
    const reader = new BoundedBodyReader(4, "metadata");
    let cancelled = false;
    const body = new ReadableStream({
      cancel() {
        cancelled = true;
      },
      start(controller) {
        controller.enqueue(new TextEncoder().encode("12345"));
      },
    });
    const response = new Response(body);

    // Act
    await reader.readText(response).catch(() => undefined);

    // Assert
    expect(cancelled).toBe(true);
  });
});
