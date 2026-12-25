import type { Page } from "playwright";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { composite, contrastRatio, hue, luminance, parseColor } from "../support/color";
import { world } from "../support/world";
import { auditIncompleteContrast, format } from "./contrast-lib";
import { closeBrowser, MATRIX, movieFixtures, openSession, savedSession, settle, sites, type Session, type ViewportName } from "./support";

beforeEach(() => world.reset());
afterAll(closeBrowser);

const state = (name: string) => MATRIX.find((s) => s.name === name)!;

/** The colour of one pixel of the rendered page, in viewport coordinates. */
async function pixel(page: Page, x: number, y: number): Promise<{ r: number; g: number; b: number }> {
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 }, animations: "disabled" });
  const [r, g, b] = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data);
  }, png.toString("base64"));
  return { r: r!, g: g!, b: b! };
}

/** Ground samples down the left gutter, where no pane is ever drawn. */
async function groundColumn(page: Page, fractions: number[]) {
  const height = page.viewportSize()!.height;
  const samples = [];
  for (const f of fractions) samples.push(await pixel(page, 3, Math.min(height - 2, Math.max(1, Math.round(f * height)))));
  return samples;
}

describe("orange gradient ground", () => {
  for (const viewport of ["desktop", "mobile"] as ViewportName[]) {
    it(`Gradient darkens toward the bottom with an orange hue throughout: ${viewport}`, async () => {
      // Arrange
      const session = await state("populated board").open(viewport);

      // Act
      const [top, mid, bottom] = await groundColumn(session.page, [0, 0.5, 1]);
      await session.close();

      // Assert
      expect(luminance(bottom!)).toBeLessThan(luminance(mid!));
      expect(luminance(mid!)).toBeLessThan(luminance(top!));
      for (const sample of [top!, mid!, bottom!]) {
        expect(hue(sample)).toBeGreaterThanOrEqual(15);
        expect(hue(sample)).toBeLessThanOrEqual(40);
      }
    });
  }

  it("Gradient covers the scrolled page: no viewport region shows another background at the end of the board", async () => {
    // Arrange
    const session = await state("populated board").open("desktop");
    const scrolled = await session.page.evaluate(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
      return { y: window.scrollY, tall: document.documentElement.scrollHeight > innerHeight };
    });

    // Act
    const column = await groundColumn(session.page, [0, 0.25, 0.5, 0.75, 1]);
    await session.close();

    // Assert
    expect(scrolled.tall).toBe(true);
    expect(scrolled.y).toBeGreaterThan(0);
    const lums = column.map(luminance);
    expect(lums).toEqual([...lums].sort((a, b) => b - a));
    for (const sample of column) {
      expect(hue(sample)).toBeGreaterThanOrEqual(15);
      expect(hue(sample)).toBeLessThanOrEqual(40);
      expect(Math.max(sample.r, sample.g, sample.b)).toBeLessThan(256);
      expect(sample.r).toBeGreaterThan(sample.b);
    }
  });

  it("puts every piece of text on a pane, never directly on the gradient", async () => {
    // Arrange
    const sessions: Session[] = await Promise.all(["populated board", "details page loaded", "open clear-all modal"].map((n) => state(n).open("desktop")));

    // Act
    const stray: string[] = [];
    for (const session of sessions) {
      stray.push(
        ...(await session.page.evaluate(() => {
          const isPane = (el: Element) => {
            const cs = getComputedStyle(el);
            const alpha = /rgba\((?:[\d.]+,\s*){3}([\d.]+)\)/.exec(cs.backgroundColor)?.[1];
            const opaque = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && (alpha === undefined || Number(alpha) >= 0.99);
            return (cs.backdropFilter !== "none" && cs.backdropFilter !== "") || opaque;
          };
          const out: string[] = [];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const parent = node.parentElement!;
            if (!node.textContent?.trim() || parent.closest("script, style, template, [hidden], .sr-only")) continue;
            const r = parent.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            let el: Element | null = parent;
            while (el && !isPane(el)) el = el.parentElement;
            if (!el || el === document.documentElement) out.push(`${parent.tagName.toLowerCase()}.${parent.className}: "${node.textContent.trim().slice(0, 30)}"`);
          }
          return out;
        })),
      );
    }
    await Promise.all(sessions.map((s) => s.close()));

    // Assert
    expect(stray).toEqual([]);
  });
});

describe("liquid-glass panes", () => {
  const PANES = ".glass, .menu__card, .menu__empty, .toast";

  it("Panes are frosted: a blur of at least 16px with raised saturation and a specular lip", async () => {
    // Arrange
    const session = await state("populated board").open("desktop");

    // Act
    const panes = await session.page.evaluate((sel) => {
      return [...document.querySelectorAll<HTMLElement>(sel)].map((el) => {
        const cs = getComputedStyle(el);
        return { name: `${el.tagName.toLowerCase()}.${el.className}`, filter: cs.backdropFilter || cs.getPropertyValue("-webkit-backdrop-filter"), shadow: cs.boxShadow };
      });
    }, PANES);
    await session.close();

    // Assert
    expect(panes.length).toBeGreaterThan(8);
    for (const pane of panes) {
      const blur = /blur\((\d+(?:\.\d+)?)px\)/.exec(pane.filter)?.[1];
      expect(Number(blur), `${pane.name} blur`).toBeGreaterThanOrEqual(16);
      expect(pane.filter, `${pane.name} saturation`).toMatch(/saturate\(/);
      expect(pane.shadow, `${pane.name} lip`).toMatch(/inset/);
    }
  });

  it("Glass is not nested: no frosted element has a frosted ancestor", async () => {
    // Arrange
    const sessions = await Promise.all(["populated board", "open winner modal", "visible toast", "details page loaded"].map((n) => state(n).open("desktop")));

    // Act
    const nested: string[] = [];
    for (const session of sessions) {
      nested.push(
        ...(await session.page.evaluate(() => {
          const frosted = (el: Element) => {
            const f = getComputedStyle(el).backdropFilter;
            return f !== "none" && f !== "";
          };
          return [...document.querySelectorAll("body *")]
            .filter((el) => frosted(el) && el.parentElement?.closest("*") && [...(function* () { for (let a = el.parentElement; a; a = a.parentElement) yield a; })()].some(frosted))
            .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
        })),
      );
    }
    await Promise.all(sessions.map((s) => s.close()));

    // Assert
    expect(nested).toEqual([]);
  });

  it("Card borders match on every side: equal widths, styles, colours, and corner radii across all panes", async () => {
    // Arrange
    const session = await state("populated board").open("desktop");

    // Act
    const measured = await session.page.evaluate((sel) => {
      return [...document.querySelectorAll<HTMLElement>(sel)].map((el) => {
        const cs = getComputedStyle(el);
        const sides = ["Top", "Right", "Bottom", "Left"] as const;
        const corners = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"] as const;
        return {
          name: `${el.tagName.toLowerCase()}.${el.className}`,
          isCard: el.classList.contains("menu__card"),
          widths: sides.map((s) => cs.getPropertyValue(`border-${s.toLowerCase()}-width`)),
          styles: sides.map((s) => cs.getPropertyValue(`border-${s.toLowerCase()}-style`)),
          colors: sides.map((s) => cs.getPropertyValue(`border-${s.toLowerCase()}-color`)),
          radii: corners.map((c) => cs.getPropertyValue(`border-${c === "TopLeft" ? "top-left" : c === "TopRight" ? "top-right" : c === "BottomRight" ? "bottom-right" : "bottom-left"}-radius`)),
        };
      });
    }, ".glass, .menu__card, .menu__empty, .toast");
    await session.close();

    // Assert
    expect(measured.length).toBeGreaterThan(8);
    for (const pane of measured) {
      expect(new Set(pane.widths).size, `${pane.name} widths ${pane.widths}`).toBe(1);
      expect(new Set(pane.styles).size, `${pane.name} styles`).toBe(1);
      expect(new Set(pane.colors).size, `${pane.name} colours`).toBe(1);
      expect(new Set(pane.radii).size, `${pane.name} radii ${pane.radii}`).toBe(1);
    }
    const cards = measured.filter((m) => m.isCard);
    expect(cards.length).toBe(6);
    expect(new Set(cards.map((c) => c.radii[0])).size).toBe(1);
    expect(new Set(cards.map((c) => c.widths[0])).size).toBe(1);
  });
});

describe("symmetric layout", () => {
  async function cardBoxes(viewport: { width: number; height: number }) {
    movieFixtures(6);
    const session = await openSession({ storage: savedSession(6) });
    await session.page.setViewportSize(viewport);
    await session.page.goto(sites().keyed);
    await settle(session.page);
    const boxes = await session.page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("#movie-grid > .menu__card")].map((c) => {
        const r = c.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      }),
    );
    await session.close();
    return boxes;
  }
  const columns = (boxes: Array<{ x: number }>) => new Set(boxes.map((b) => Math.round(b.x))).size;

  it("Board columns are equal: first-row cards share one width and one gap", async () => {
    // Arrange
    const viewport = { width: 1280, height: 800 };

    // Act
    const boxes = await cardBoxes(viewport);
    const firstRow = boxes.filter((b) => Math.abs(b.y - boxes[0]!.y) < 1);
    const gaps = firstRow.slice(1).map((b, i) => b.x - (firstRow[i]!.x + firstRow[i]!.width));
    const rowGap = boxes[3]!.y - (boxes[0]!.y + boxes[0]!.height);

    // Assert
    expect(firstRow).toHaveLength(3);
    expect(new Set(firstRow.map((b) => Math.round(b.width))).size).toBe(1);
    expect(Math.abs(gaps[0]! - gaps[1]!)).toBeLessThan(0.5);
    expect(Math.abs(gaps[0]! - rowGap)).toBeLessThan(1);
  });

  it("Board steps down on narrow viewports: three, two, and one columns", async () => {
    // Arrange
    const widths = [1280, 800, 400];

    // Act
    const counts = [];
    for (const width of widths) counts.push(columns(await cardBoxes({ width, height: 800 })));

    // Assert
    expect(counts).toEqual([3, 2, 1]);
  });

  it("splits the hero into two equal columns on wide viewports and one on narrow ones", async () => {
    // Arrange
    const measure = async (width: number) => {
      const session = await openSession();
      await session.page.setViewportSize({ width, height: 800 });
      await session.page.goto(sites().keyed);
      const boxes = await session.page.evaluate(() => [".hero__panel", ".hero__tools"].map((s) => document.querySelector(s)!.getBoundingClientRect().width));
      await session.close();
      return boxes;
    };

    // Act
    const [wide, narrow] = [await measure(1280), await measure(800)];

    // Assert
    expect(Math.abs(wide[0]! - wide[1]!)).toBeLessThan(1);
    expect(narrow[0]).toBeCloseTo(narrow[1]!, 0);
    expect(narrow[0]!).toBeGreaterThan(wide[0]! * 1.3);
  });
});

describe("fallbacks and preferences", () => {
  /** Forces the `@supports not (backdrop-filter)` rules on, as a browser without backdrop filters would. */
  async function disableBackdropFilters(page: Page): Promise<number> {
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

  const paneFills = (page: Page) =>
    page.evaluate((sel) => [...document.querySelectorAll<HTMLElement>(sel)].map((el) => {
      const cs = getComputedStyle(el);
      return { name: `${el.tagName.toLowerCase()}.${el.className}`, color: cs.backgroundColor, image: cs.backgroundImage, filter: cs.backdropFilter };
    }), ".glass, .menu__card, .menu__empty, .toast");

  it("Fallback fill is opaque: panes lose the backdrop filter and keep AA contrast", async () => {
    // Arrange
    const session = await state("populated board").open("desktop");
    await session.page.click("#clear-all");
    const forced = await disableBackdropFilters(session.page);

    // Act
    const panes = await paneFills(session.page);
    const { failures } = await auditIncompleteContrast(session.page);
    await session.close();

    // Assert
    expect(forced).toBeGreaterThan(0);
    expect(panes.length).toBeGreaterThan(8);
    for (const pane of panes) {
      expect(parseColor(pane.color).a, `${pane.name} fill`).toBe(1);
      expect(pane.image, `${pane.name} image`).toBe("none");
      expect(pane.filter, `${pane.name} filter`).toBe("none");
    }
    expect(failures.map(format)).toEqual([]);
  });

  it("Reduced transparency uses opaque panes with no backdrop filter", async () => {
    // Arrange
    const session = await openSession();
    movieFixtures(4);
    const cdp = await session.context.newCDPSession(session.page);
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
    await session.page.goto(sites().keyed);
    await session.page.evaluate(() => localStorage.setItem("shortlistBoard.v1", JSON.stringify([{ id: "tt0000001", title: "A", year: 2000, rating: null, posterUrl: null, status: "ready", source: "imdb" }])));
    await session.page.reload();
    await settle(session.page);

    // Act
    const matches = await session.page.evaluate(() => matchMedia("(prefers-reduced-transparency: reduce)").matches);
    const panes = await paneFills(session.page);
    const scrim = await session.page.evaluate(() => getComputedStyle(document.querySelector(".modal__scrim")!).backdropFilter);
    await session.close();

    // Assert
    expect(matches).toBe(true);
    expect(panes.length).toBeGreaterThan(8);
    for (const pane of panes) {
      expect(parseColor(pane.color).a, `${pane.name} fill`).toBe(1);
      expect(pane.filter, `${pane.name} filter`).toBe("none");
    }
    expect(scrim).toBe("none");
  });

  it("Reduced motion disables animation: cards, toasts, and the winner celebration run nothing", async () => {
    // Arrange
    movieFixtures(4);
    const session = await openSession({ reducedMotion: "reduce", storage: savedSession(4, { budget: 2, votes: { tt0000001: 2 } }) });
    await session.page.goto(sites().keyed);
    await settle(session.page);
    await session.page.fill("#imdb-input", "not a link");
    await session.page.press("#imdb-input", "Enter");
    await session.page.click("#show-winner");
    await session.page.waitForSelector("#winner-modal:not([hidden])");

    // Act
    const running = await session.page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => (a as CSSAnimation).animationName ?? a.constructor.name));
    const toasts = await session.page.locator("#toast-region .toast").count();
    await session.close();

    // Assert
    expect(toasts).toBe(1);
    expect(running).toEqual([]);
  });

  it("runs the entrance animations when motion is allowed, so the reduced-motion check is meaningful", async () => {
    // Arrange
    movieFixtures(4);
    const session = await openSession({ reducedMotion: "no-preference", storage: savedSession(4) });

    // Act
    await session.page.goto(sites().keyed);
    const names = await session.page.evaluate(() => document.getAnimations().map((a) => (a as CSSAnimation).animationName));
    await session.close();

    // Assert
    expect(names.length).toBeGreaterThan(0);
  });
});
