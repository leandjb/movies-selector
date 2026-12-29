export interface JourneyViewport {
  width: number;
  height: number;
}

export interface JourneyOpenOptions {
  viewport?: JourneyViewport;
  touch?: boolean;
  storage?: Record<string, string>;
  storageUnavailable?: boolean;
  initScript?: string;
  replay?: RecordedResponse[];
}

export interface JourneyPage {
  goto(url: string): Promise<void>;
  reload(): Promise<void>;
  click(selector: string): Promise<void>;
  tap(selector: string): Promise<void>;
  fill(selector: string, value: string): Promise<void>;
  focus(selector: string): Promise<void>;
  press(selector: string, key: string): Promise<void>;
  remote(keyCode: number): Promise<void>;
  text(selector: string): Promise<string>;
  attribute(selector: string, name: string): Promise<string | null>;
  active(): Promise<string | null>;
  count(selector: string): Promise<number>;
  isVisible(selector: string): Promise<boolean>;
  waitFor(selector: string, state?: "attached" | "detached" | "visible" | "hidden"): Promise<void>;
  addInitScript(source: string): Promise<void>;
  evaluate<Result>(operation: () => Result): Promise<Result>;
  userAgent(): Promise<string>;
  pageErrors(): string[];
  assertNoPageErrors(): void;
  assertNoUnmatchedRequests(): void;
  close(): Promise<void>;
}

export interface JourneyBrowser {
  readonly engine: string;
  open(options?: JourneyOpenOptions): Promise<JourneyPage>;
  close(): Promise<void>;
}
import type { RecordedResponse } from "../../support/e2e-fixtures";

