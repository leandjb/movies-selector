import AxeBuilder from "@axe-core/playwright";
import type { Page } from "playwright";
import { composite, contrastRatio, luminance, parseColor, type Rgba } from "../support/color";

/*
 * Pixel-sampled contrast (design D7). axe-core cannot compute contrast over gradients and backdrop filters, so
 * for each element it reports as incomplete we hide the element's text, screenshot the area behind it, and take
 * the darkest and lightest background pixels. The reported ratio is the worst case between the computed text
 * colour and any background pixel behind the text.
 */

export interface TextFinding {
  target: string;
  text: string;
  ratio: number;
  required: number;
}

export interface BoundaryFinding {
  target: string;
  kind: "control boundary" | "focus indicator";
  ratio: number;
  required: number;
}

export const format = (f: TextFinding | BoundaryFinding): string =>
  `${f.target}${"text" in f ? ` "${f.text.slice(0, 40)}"` : ` (${f.kind})`} measured ${f.ratio.toFixed(2)}:1, needs ${f.required}:1`;

interface Probe {
  rect: { x: number; y: number; width: number; height: number };
  color: string;
  fontSize: number;
  fontWeight: number;
  text: string;
}

const PROBE_CSS = `.__probe, .__probe * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; }
.__probe::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important; }`;

/** Darkest and lightest pixels of a viewport-relative clip, decoded in the page from a PNG screenshot. */
async function sample(page: Page, clip: { x: number; y: number; width: number; height: number }, raw = false) {
  const png = await page.screenshot({ clip, animations: "disabled", caret: "hide" });
  return page.evaluate(async ({ b64, keep }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const lum = (r: number, g: number, b: number) => {
      const ch = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
    };
    let darkest = [255, 255, 255];
    let lightest = [0, 0, 0];
    let dl = Infinity;
    let ll = -1;
    for (let i = 0; i < data.length; i += 4) {
      const l = lum(data[i]!, data[i + 1]!, data[i + 2]!);
      if (l < dl) [dl, darkest] = [l, [data[i]!, data[i + 1]!, data[i + 2]!]];
      if (l > ll) [ll, lightest] = [l, [data[i]!, data[i + 1]!, data[i + 2]!]];
    }
    return { darkest, lightest, width: canvas.width, pixels: keep ? Array.from(data) : [] };
  }, { b64: png.toString("base64"), keep: raw });
}

const rgb = ([r, g, b]: number[]): Rgba => ({ r: r!, g: g!, b: b!, a: 1 });

/** Worst-case ratio of a text colour against a background that ranges between two pixel colours. */
function worstRatio(text: Rgba, darkest: Rgba, lightest: Rgba): number {
  const textLum = luminance(composite(text, lightest));
  // A text colour between the two extremes meets some background of its own luminance.
  if (textLum > luminance(darkest) && textLum < luminance(lightest)) return 1;
  return Math.min(
    contrastRatio(composite(text, darkest), darkest),
    contrastRatio(composite(text, lightest), lightest),
  );
}

/** Settles entrance and celebration animations so geometry and colours are final before sampling. */
export async function settleAnimations(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      try {
        animation.finish();
      } catch {
        animation.cancel(); // infinite animations cannot finish
      }
    }
  });
}

/** Measures the contrast of one element's text against the pixels rendered behind it. */
export async function measureText(page: Page, selector: string): Promise<TextFinding> {
  await settleAnimations(page);
  await page.addStyleTag({ content: PROBE_CSS }).catch(() => undefined);
  const probe: Probe | null = await page.evaluate((sel) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) return null;
    el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    /** Union of the rectangles of the element's rendered text, ignoring visually hidden (sr-only) text. */
    const textRect = () => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let box: DOMRect | null = null;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim() || node.parentElement?.closest(".sr-only")) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const r = range.getBoundingClientRect();
        box = box
          ? new DOMRect(Math.min(box.x, r.x), Math.min(box.y, r.y), Math.max(box.right, r.right) - Math.min(box.x, r.x), Math.max(box.bottom, r.bottom) - Math.min(box.y, r.y))
          : r;
      }
      if (box) return box;
      const outer = el.getBoundingClientRect();
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return outer;
      // A field's text (value or placeholder) sits in its content box.
      const cs = getComputedStyle(el);
      const inset = (side: "Top" | "Right" | "Bottom" | "Left") => parseFloat(cs[`border${side}Width`]) + parseFloat(cs[`padding${side}`]);
      return new DOMRect(outer.x + inset("Left"), outer.y + inset("Top"), outer.width - inset("Left") - inset("Right"), outer.height - inset("Top") - inset("Bottom"));
    };
    // Controls that only appear on focus (the skip link) are measured in their focused position.
    if (textRect().x < 0 || textRect().x > innerWidth) el.focus({ preventScroll: true });
    const raw = textRect();
    const own = el.getBoundingClientRect();
    // Overflowing text (ellipsis, clipped) is only visible inside the element's own box.
    const clipX = Math.max(raw.x, own.x);
    const clipY = Math.max(raw.y, own.y);
    const r = new DOMRect(clipX, clipY, Math.max(0, Math.min(raw.right, own.right) - clipX), Math.max(0, Math.min(raw.bottom, own.bottom) - clipY));
    // Content hidden behind an open modal or its scrim is not what the visitor reads; skip it.
    const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.x + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.y + r.height / 2)));
    if (!top || !(el === top || el.contains(top) || top.contains(el))) return null;
    const x = Math.max(0, Math.floor(r.x));
    const y = Math.max(0, Math.floor(r.y));
    const width = Math.min(innerWidth, Math.ceil(r.x + r.width)) - x;
    const height = Math.min(innerHeight, Math.ceil(r.y + r.height)) - y;
    if (width < 1 || height < 1) return null;
    // Read the computed values before the probe class makes the text transparent.
    const style = getComputedStyle(el);
    const isField = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
    const info = {
      color: isField && !el.value ? getComputedStyle(el, "::placeholder").color : style.color,
      fontSize: parseFloat(style.fontSize),
      fontWeight: Number(style.fontWeight) || 400,
      text: (isField ? el.value || el.placeholder : (el.textContent ?? "")).replace(/\s+/g, " ").trim(),
    };
    el.classList.add("__probe");
    return { rect: { x, y, width, height }, ...info };
  }, selector);
  if (!probe) return { target: selector, text: "(not visible)", ratio: Number.POSITIVE_INFINITY, required: 4.5 };
  try {
    const { darkest, lightest } = await sample(page, probe.rect);
    const large = probe.fontSize >= 24 || (probe.fontSize >= 18.66 && probe.fontWeight >= 700);
    const ratio = worstRatio(parseColor(probe.color), rgb(darkest), rgb(lightest));
    if (process.env.CONTRAST_DEBUG) console.log("PROBE", selector, JSON.stringify({ probe, darkest, lightest, ratio }));
    return { target: selector, text: probe.text, ratio, required: large ? 3 : 4.5 };
  } finally {
    await page.evaluate((sel) => document.querySelector(sel)?.classList.remove("__probe"), selector);
  }
}

/** CSS selectors for the elements axe-core could not decide contrast for (gradients, backdrop filters). */
export async function incompleteContrastTargets(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  const targets = results.incomplete.flatMap((r) => r.nodes.map((n) => n.target.flat().join(" ")));
  return [...new Set(targets)];
}

/** Measures every axe-incomplete text node on the page and returns those below their AA threshold. */
export async function auditIncompleteContrast(page: Page): Promise<{ checked: number; failures: TextFinding[] }> {
  const targets = await incompleteContrastTargets(page);
  const failures: TextFinding[] = [];
  for (const target of targets) {
    const finding = await measureText(page, target);
    if (finding.ratio < finding.required) failures.push(finding);
  }
  return { checked: targets.length, failures };
}

/** Contrast between a control's outermost edge pixel and the pane behind it (WCAG 1.4.11, 3:1). */
export async function measureBoundary(page: Page, selector: string): Promise<BoundaryFinding | null> {
  const rect = await page.evaluate((sel) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) return null;
    el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
  }, selector);
  if (!rect) return null;
  // One row through the middle of the left edge: 8px outside the control, then 8px inside it.
  const x = Math.round(rect.x) - 8;
  const y = Math.floor(rect.y + rect.height / 2);
  if (x < 0) return null;
  const { pixels, width } = await sample(page, { x, y, width: 16, height: 1 }, true);
  const at = (col: number) => ({ r: pixels[col * 4]!, g: pixels[col * 4 + 1]!, b: pixels[col * 4 + 2]!, a: 1 });
  const outside = at(2);
  // Layout snaps to device pixels, so the first painted edge pixel is one of the columns around the boundary.
  const ratio = Math.max(...[7, 8, 9, 10].filter((c) => c < width).map((c) => contrastRatio(at(c), outside)));
  return { target: selector, kind: "control boundary", ratio, required: 3 };
}
