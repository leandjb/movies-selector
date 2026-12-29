import puppeteer, { type Browser, type BrowserContext, type ElementHandle, type Page } from "puppeteer-core";
import { FixtureReplay } from "../../support/e2e-fixtures";
import type { JourneyBrowser, JourneyOpenOptions, JourneyPage } from "./journey-browser";

class LegacyChromiumPage implements JourneyPage {
  readonly #errors: string[] = [];

  constructor(
    private readonly page: Page,
    private readonly context: BrowserContext,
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
    await this.page.waitForSelector(selector, { visible: true });
    const element = await this.element(selector);
    await this.page.$eval(selector, (node: Element) =>
      node.scrollIntoView({ block: "center", inline: "center" }),
    );
    await element.click();
  }

  async tap(selector: string): Promise<void> {
    await this.element(selector).then((element) => element.tap());
  }

  async fill(selector: string, value: string): Promise<void> {
    await this.page.$eval(selector, (element) => {
      const input = element as HTMLInputElement;
      input.value = "";
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await this.page.type(selector, value);
  }

  async focus(selector: string): Promise<void> {
    await this.page.focus(selector);
  }

  async press(selector: string, key: string): Promise<void> {
    await this.element(selector).then((element) => element.press(key));
  }

  async remote(keyCode: number): Promise<void> {
    const client = await this.page.target().createCDPSession();
    const keyNames: Record<number, string> = {
      13: "Enter",
      37: "ArrowLeft",
      38: "ArrowUp",
      39: "ArrowRight",
      40: "ArrowDown",
      461: "GoBack",
    };
    await client.send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key: keyNames[keyCode] ?? "Unidentified",
      windowsVirtualKeyCode: keyCode,
    });
    await client.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: keyNames[keyCode] ?? "Unidentified",
      windowsVirtualKeyCode: keyCode,
    });
  }

  async text(selector: string): Promise<string> {
    return this.page.$eval(selector, (element) => element.textContent || "");
  }

  async attribute(selector: string, name: string): Promise<string | null> {
    return this.page.$eval(selector, (element) => element.getAttribute(name));
  }

  async active(): Promise<string | null> {
    return this.page.evaluate(() => {
      const element = document.activeElement;
      if (!(element instanceof HTMLElement) || element === document.body) return null;
      const id = element.getAttribute("data-id");
      return `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${id ? `[data-id="${id}"]` : ""}`;
    });
  }

  async count(selector: string): Promise<number> {
    return (await this.page.$$(selector)).length;
  }

  async isVisible(selector: string): Promise<boolean> {
    await this.element(selector);
    return this.page.$eval(selector, (node) => {
      const style = getComputedStyle(node);
      return style.display !== "none" && style.visibility !== "hidden";
    });
  }

  async waitFor(
    selector: string,
    state: "attached" | "detached" | "visible" | "hidden" = "visible",
  ): Promise<void> {
    await this.page.waitForSelector(selector, {
      hidden: state === "hidden" || state === "detached",
      visible: state === "visible",
    });
  }

  async addInitScript(source: string): Promise<void> {
    await this.page.evaluateOnNewDocument(new Function(source) as () => void);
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

  private async element(selector: string): Promise<ElementHandle> {
    const element = await this.page.$(selector);
    if (!element) throw new Error(`Element not found: ${selector}`);
    return element;
  }
}

export class LegacyChromiumDriver implements JourneyBrowser {
  readonly engine = "chromium79";
  #browser: Browser | null = null;

  async open(options: JourneyOpenOptions = {}): Promise<JourneyPage> {
    const executablePath = process.env.CHROMIUM79_PATH;
    if (!executablePath) throw new Error("CHROMIUM79_PATH is required for Chromium 79 journeys");
    const browser = await this.start(executablePath);
    const context = await browser.createIncognitoBrowserContext();
    const page = await context.newPage();
    const replay = options.replay ? new FixtureReplay(options.replay) : null;
    if (replay) {
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        if (!replay.isThirdParty(request.url())) {
          void request.continue();
          return;
        }
        const response = replay.response(request.method(), request.url());
        if (!response) {
          replay.recordUnmatched(request.method(), request.url());
          void request.abort();
          return;
        }
        void request.respond({
          status: response.status,
          headers: response.headers,
          body: response.body,
        });
      });
    }
    const viewport = options.viewport ?? { width: 1280, height: 720 };
    await page.setViewport({
      ...viewport,
      hasTouch: options.touch ?? false,
      isMobile: options.touch ?? false,
    });
    if (options.storage) {
      await page.evaluateOnNewDocument((values) => {
        for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
      }, options.storage);
    }
    if (options.storageUnavailable) {
      await page.evaluateOnNewDocument(() => {
        Object.defineProperty(window, "localStorage", {
          configurable: true,
          get() {
            throw new DOMException("Storage is blocked.", "SecurityError");
          },
        });
      });
    }
    if (options.initScript) await page.evaluateOnNewDocument(new Function(options.initScript) as () => void);
    return new LegacyChromiumPage(page, context, replay);
  }

  async close(): Promise<void> {
    await this.#browser?.close();
    this.#browser = null;
  }

  private async start(executablePath: string): Promise<Browser> {
    if (this.#browser) return this.#browser;
    this.#browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
    return this.#browser;
  }
}
