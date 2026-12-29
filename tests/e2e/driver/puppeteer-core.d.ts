declare module "puppeteer-core" {
  export interface LaunchOptions {
    executablePath: string;
    headless: boolean;
    args?: string[];
  }

  export interface Viewport {
    width: number;
    height: number;
    isMobile?: boolean;
    hasTouch?: boolean;
  }

  export interface ElementHandle {
    click(): Promise<void>;
    tap(): Promise<void>;
    focus(): Promise<void>;
    type(value: string): Promise<void>;
    press(key: string): Promise<void>;
  }

  export interface CDPSession {
    send(method: string, params: Record<string, unknown>): Promise<void>;
  }

  export interface Target {
    createCDPSession(): Promise<CDPSession>;
  }

  export interface Page {
    on(event: "pageerror", handler: (error: Error) => void): void;
    on(event: "request", handler: (request: Request) => void): void;
    setRequestInterception(enabled: boolean): Promise<void>;
    goto(url: string, options?: { waitUntil?: string }): Promise<void>;
    reload(options?: { waitUntil?: string }): Promise<void>;
    $(selector: string): Promise<ElementHandle | null>;
    $$(selector: string): Promise<ElementHandle[]>;
    $eval<Result>(selector: string, pageFunction: (element: Element) => Result): Promise<Result>;
    waitForSelector(selector: string, options?: { hidden?: boolean; visible?: boolean }): Promise<void>;
    setViewport(viewport: Viewport): Promise<void>;
    type(selector: string, value: string): Promise<void>;
    focus(selector: string): Promise<void>;
    click(selector: string): Promise<void>;
    tap(selector: string): Promise<void>;
    evaluate<Result>(pageFunction: () => Result): Promise<Result>;
    evaluateOnNewDocument<Argument>(
      pageFunction: (argument: Argument) => unknown,
      argument: Argument,
    ): Promise<void>;
    evaluateOnNewDocument(pageFunction: () => unknown): Promise<void>;
    target(): Target;
    close(): Promise<void>;
  }

  export interface BrowserContext {
    newPage(): Promise<Page>;
    close(): Promise<void>;
  }

  export interface Browser {
    createIncognitoBrowserContext(): Promise<BrowserContext>;
    close(): Promise<void>;
  }

  export interface Request {
    method(): string;
    url(): string;
    respond(options: { status?: number; headers?: Record<string, string>; body?: string }): Promise<void>;
    abort(errorCode?: string): Promise<void>;
    continue(): Promise<void>;
  }

  const puppeteer: {
    launch(options: LaunchOptions): Promise<Browser>;
  };

  export default puppeteer;
}
