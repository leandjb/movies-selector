import type { Page } from "playwright";

/*
 * Pixel proof that a pane blurs what is behind it. A hard light/dark split is painted behind the ground layer;
 * the width over which its luminance steps from 10% to 90% is measured along a row inside the pane. Behind a
 * frosted pane the step is spread across the blur radius; in the open it stays one or two pixels wide.
 */

const SPLIT_ID = "__glass_split";

/** A fixed, full-viewport, hard-edged white/black split above `body::before` and below every pane. */
export async function injectSplit(page: Page, edgeX: number): Promise<void> {
  await page.evaluate(
    ({ id, x }) => {
      document.getElementById(id)?.remove();
      const div = document.createElement("div");
      div.id = id;
      div.style.cssText = `position:fixed;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(90deg,#fff 0,#fff ${x}px,#000 ${x}px,#000 100%)`;
      document.body.append(div);
    },
    { id: SPLIT_ID, x: Math.round(edgeX) },
  );
}

/** Luminance (0 to 255) of each pixel of a one-pixel-high strip, in viewport coordinates. */
export async function lumaRow(page: Page, x: number, y: number, width: number): Promise<number[]> {
  const png = await page.screenshot({ clip: { x, y, width, height: 1 }, animations: "disabled", caret: "hide" });
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = 1;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, 1).data;
    return Array.from({ length: canvas.width }, (_, i) => 0.2126 * data[i * 4]! + 0.7152 * data[i * 4 + 1]! + 0.0722 * data[i * 4 + 2]!);
  }, png.toString("base64"));
}

/** Pixels between the 10% and 90% levels of a luminance step, normalised by the plateaus at both ends. */
export function riseDistance(row: number[]): number {
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const lo = mean(row.slice(0, 4));
  const hi = mean(row.slice(-4));
  const span = hi - lo;
  if (Math.abs(span) < 6) return Number.NaN; // no visible step to measure
  const level = (v: number) => (v - lo) / span;
  const first = (threshold: number) => row.findIndex((v) => level(v) >= threshold);
  return first(0.9) - first(0.1);
}

export interface PaneProof {
  /** Rise distance behind the pane. */
  behind: number;
  /** Rise distance with the pane hidden: the raw edge. */
  raw: number;
  /** Rise distance beside the pane, or null when the page leaves no room there. */
  outside: number | null;
}

const PANES = ".glass, .menu__card, .menu__empty, .toast";
const ISOLATE_ID = "__glass_isolate";

/** Hides every pane except `selector`'s first match, so only the pane under test can blur the split. */
async function isolate(page: Page, selector: string, hideTarget: boolean): Promise<void> {
  await page.evaluate(
    ({ id, sel, panes, hide }) => {
      document.getElementById(id)?.remove();
      for (const el of document.querySelectorAll("[data-glass-target]")) el.removeAttribute("data-glass-target");
      const target = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0)!;
      target.setAttribute("data-glass-target", "");
      const style = document.createElement("style");
      style.id = id;
      style.textContent = `:is(${panes}):not([data-glass-target]){visibility:hidden !important}${hide ? "[data-glass-target]{visibility:hidden !important}" : ""}`;
      document.head.append(style);
    },
    { id: ISOLATE_ID, sel: selector, panes: PANES, hide: hideTarget },
  );
}

/** Measures one pane (the first match of `selector`, scrolled into view) against a hard edge behind it. */
export async function proveBlur(page: Page, selector: string): Promise<PaneProof> {
  const rect = await page.evaluate((sel) => {
    const el = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0)!;
    el.scrollIntoView({ block: "center", behavior: "instant" });
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  }, selector);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const after = await page.evaluate((sel) => {
    const el = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0)!;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  }, selector);
  const row = Math.round(after.y) + 6;
  const half = Math.min(70, Math.floor(after.width / 2) - 4);
  const center = Math.round(after.x + after.width / 2);
  void rect;

  await isolate(page, selector, false);
  await injectSplit(page, center);
  const behind = riseDistance(await lumaRow(page, center - half, row, half * 2));

  await isolate(page, selector, true);
  const raw = riseDistance(await lumaRow(page, center - half, row, half * 2));
  await isolate(page, selector, false);

  // Beside the pane: an edge 8px outside its nearest free side, read over a 12px window.
  const viewportWidth = page.viewportSize()!.width;
  let outside: number | null = null;
  const side = after.x >= 16 ? "left" : viewportWidth - (after.x + after.width) >= 16 ? "right" : null;
  if (side) {
    const edge = side === "left" ? Math.round(after.x) - 8 : Math.round(after.x + after.width) + 8;
    await injectSplit(page, edge);
    outside = riseDistance(await lumaRow(page, edge - 6, row, 12));
  }
  await page.evaluate(
    ({ split, isolateId }) => {
      document.getElementById(split)?.remove();
      document.getElementById(isolateId)?.remove();
      for (const el of document.querySelectorAll("[data-glass-target]")) el.removeAttribute("data-glass-target");
    },
    { split: SPLIT_ID, isolateId: ISOLATE_ID },
  );
  return { behind, raw, outside };
}

/** Colours of `count` ground pixels along the row at `fraction` of the viewport height, with every pane hidden. */
export async function groundRow(page: Page, fraction: number, count: number): Promise<Array<{ r: number; g: number; b: number }>> {
  await page.evaluate(
    ({ id, panes }) => {
      const style = document.createElement("style");
      style.id = id;
      style.textContent = `:is(${panes}){visibility:hidden !important}`;
      document.head.append(style);
    },
    { id: ISOLATE_ID, panes: PANES },
  );
  const { width, height } = page.viewportSize()!;
  const y = Math.round(height * fraction);
  const png = await page.screenshot({ clip: { x: 0, y, width, height: 1 }, animations: "disabled", caret: "hide" });
  const row = await page.evaluate(
    async ({ b64, n }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = 1;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, 1).data;
      return Array.from({ length: n }, (_, i) => {
        const x = Math.min(canvas.width - 1, Math.round(((i + 0.5) / n) * canvas.width));
        return { r: data[x * 4]!, g: data[x * 4 + 1]!, b: data[x * 4 + 2]! };
      });
    },
    { b64: png.toString("base64"), n: count },
  );
  await page.evaluate((id) => document.getElementById(id)?.remove(), ISOLATE_ID);
  return row;
}

/** Forces the `@supports not (backdrop-filter)` rules on, as a browser without backdrop filters would. Returns how many rules applied. */
export async function disableBackdropFilters(page: Page): Promise<number> {
  return page.evaluate(() => {
    const rules: string[] = [];
    for (const sheet of [...document.styleSheets]) {
      for (const rule of [...sheet.cssRules]) {
        if (rule instanceof CSSSupportsRule && /not/.test(rule.conditionText) && /backdrop-filter/.test(rule.conditionText)) {
          rules.push(...[...rule.cssRules].map((r) => r.cssText));
        }
      }
    }
    const style = document.createElement("style");
    style.textContent = rules.join("\n");
    document.head.append(style);
    return rules.length;
  });
}
