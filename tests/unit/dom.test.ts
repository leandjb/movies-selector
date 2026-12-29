import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { replaceContent } from "../../src/scripts/dom";

describe("DOM helpers", () => {
  it("replaceContent clears the parent and appends all replacement nodes", () => {
    // Arrange
    const { document } = new JSDOM("<div id='parent'><span>old</span></div>").window;
    const parent = document.getElementById("parent")!;
    const first = document.createElement("strong");
    first.textContent = "new";
    const second = document.createTextNode(" content");

    // Act
    replaceContent(parent, first, second);

    // Assert
    expect(parent.textContent).toBe("new content");
    expect([...parent.childNodes]).toEqual([first, second]);
  });
});
