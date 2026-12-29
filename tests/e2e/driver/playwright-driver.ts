import {
  chromium,
  firefox,
  webkit,
  type Browser,
  type BrowserContext,
  type BrowserType,
  type Page,
} from "playwright";
import { FixtureReplay } from "../../support/e2e-fixtures";
import type {
  JourneyBrowser,
  JourneyOpenOptions,
  JourneyPage,
} from "./journey-browser";

export type PlaywrightEngine = "chromium" | "firefox" | "webkit";

class PlaywrightPage implements JourneyPage {
  readonly #errors: string[] = [];

  constructor(
    private readonly page: Page,
    private readonly context: BrowserContext,
    private readonly engine: PlaywrightEngine,
    private readonly replay: FixtureReplay | null,
  ) {
    page.on("pageerror", (error) => this.#errors.push(error.message));
  }

  async goto(url: string): Promise<void> {
    await this.page.goto(url, { waitUntil: "domcontentloaded" });
  }

  async reload(): Promise<void> {
    await this.page.reload({ waitUntil: "domcontentloaded" });
  }

  async click(selector: string): Promise<void> {
    await this.page.locator(selector).click();
  }

  async tap(selector: string): Promise<void> {
    await this.page.locator(selector).tap();
  }

  async fill(selector: string, value: string): Promise<void> {
    await this.page.locator(selector).fill(value);
  }

  async focus(selector: string): Promise<void> {
    await this.page.locator(selector).focus();
  }

  async press(selector: string, key: string): Promise<void> {
    await this.page.locator(selector).press(key);
  }

  async remote(keyCode: number): Promise<void> {
    const keyNames: Record<number, string> = {
      13: "Enter",
      37: "ArrowLeft",
      38: "ArrowUp",
      39: "ArrowRight",
      40: "ArrowDown",
      461: "GoBack",
    };
    const key = keyNames[keyCode] ?? "Unidentified";
    if (this.engine === "chromium") {
      const client = await this.context.newCDPSession(this.page);
      await client.send("Input.dispatchKeyEvent", { type: "keyDown", key, windowsVirtualKeyCode: keyCode });
      await client.send("Input.dispatchKeyEvent", { type: "keyUp", key, windowsVirtualKeyCode: keyCode });
      await client.detach();
      return;
    }
    await this.page.evaluate(({ code, name }) => {
      const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
      Object.defineProperty(event, "keyCode", { value: code });
      (document.activeElement ?? document.body).dispatchEvent(event);
    }, { code: keyCode, name: key });
  }

  async text(selector: string): Promise<string> {
    return (await this.page.locator(selector).textContent()) ?? "";
  }

  async attribute(selector: string, name: string): Promise<string | null> {
    return this.page.locator(selector).getAttribute(name);
  }

  async active(): Promise<string | null> {
    return this.page.evaluate(() => {
      const element = document.activeElement;
      if (!(element instanceof HTMLElement) || element === document.body) return null;
      return `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${element.getAttribute("data-id") ? `[data-id="${element.getAttribute("data-id")}"]` : ""}`;
    });
  }

  async count(selector: string): Promise<number> {
    return this.page.locator(selector).count();
  }

  async isVisible(selector: string): Promise<boolean> {
    return this.page.locator(selector).isVisible();
  }

  async waitFor(selector: string, state: "attached" | "detached" | "visible" | "hidden" = "visible"): Promise<void> {
    await this.page.locator(selector).waitFor({ state });
  }

  async addInitScript(source: string): Promise<void> {
    await this.page.addInitScript(source);
  }

  async evaluate<Result>(operation: () => Result): Promise<Result> {
    return this.page.evaluate(operation);
  }

  async userAgent(): Promise<string> {
    return this.page.evaluate(() => navigator.userAgent);
  }

  pageErrors(): string[] {
    return [...this.#errors];
  }

  assertNoPageErrors(): void {
    if (this.#errors.length > 0) throw new Error(`Page error: ${this.#errors.join("; ")}`);
  }

  assertNoUnmatchedRequests(): void {
    this.replay?.assertNoUnmatchedRequests();
  }

  async close(): Promise<void> {
    await this.context.close();
  }
}

export class PlaywrightDriver implements JourneyBrowser {
  readonly engine: PlaywrightEngine;
  #browser: Browser | null = null;

  constructor(engine: PlaywrightEngine) {
    this.engine = engine;
  }

  async open(options: JourneyOpenOptions = {}): Promise<JourneyPage> {
    const browser = await this.start();
    const viewport = options.viewport ?? { width: 1280, height: 720 };
    const context = await browser.newContext({
      viewport,
      hasTouch: options.touch ?? false,
      isMobile: options.touch === true && this.engine !== "firefox",
    });
    const page = await context.newPage();
    const replay = options.replay ? new FixtureReplay(options.replay) : null;
    if (replay) {
      await context.route("**/*", async (route) => {
        const request = route.request();
        if (!replay.isThirdParty(request.url())) {
          await route.continue();
          return;
        }
        const response = replay.response(request.method(), request.url());
        if (!response) {
          replay.recordUnmatched(request.method(), request.url());
          await route.abort("blockedbyclient");
          return;
        }
        await route.fulfill({
          status: response.status,
          headers: response.headers,
          body: response.body,
        });
      });
    }
    if (options.storage) {
      const storage = options.storage;
      await page.addInitScript((entries) => {
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
      }, storage);
    }
    if (options.storageUnavailable) {
      await page.addInitScript(() => {
        Object.defineProperty(window, "localStorage", {
          configurable: true,
          get() {
            throw new DOMException("Storage is blocked.", "SecurityError");
          },
        });
      });
    }
    if (options.initScript) await page.addInitScript(options.initScript);
    return new PlaywrightPage(page, context, this.engine, replay);
  }

  async close(): Promise<void> {
    await this.#browser?.close();
    this.#browser = null;
  }

  private async start(): Promise<Browser> {
    if (this.#browser) return this.#browser;
    const launchers: Record<PlaywrightEngine, BrowserType> = { chromium, firefox, webkit };
    this.#browser = await launchers[this.engine].launch({ headless: true });
    return this.#browser;
  }
}
