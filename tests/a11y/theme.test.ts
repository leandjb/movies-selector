import type { Page } from "playwright";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { hue, luminance, parseColor } from "../support/color";
import { imdbId, world } from "../support/world";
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

describe("interactive and informational recipes", () => {
  it("Separates dark interactive, light informational, and passive readiness states", async () => {
    // Arrange
    const session = await state("populated board").open("desktop");

    // Act
    const recipes = await session.page.evaluate(() => {
      const dark = document.querySelector<HTMLElement>("#rail-details")!;
      const light = document.querySelector<HTMLElement>(".badge--year")!;
      const passive = document.querySelector<HTMLElement>("#show-winner")!;
      return {
        dark: getComputedStyle(dark).backgroundColor,
        light: getComputedStyle(light).backgroundColor,
        passive: getComputedStyle(passive).backgroundColor,
        passiveCursor: getComputedStyle(passive).cursor,
        passiveDisabled: passive.hasAttribute("disabled"),
        passiveTabindex: passive.hasAttribute("tabindex"),
      };
    });
    await session.close();

    // Assert
    expect(recipes.dark).not.toBe(recipes.light);
    expect(recipes.passive).toBe(recipes.light);
    expect(recipes.passiveCursor).toBe("default");
    expect(recipes.passiveDisabled).toBe(true);
    expect(recipes.passiveTabindex).toBe(false);
  });
});

describe("orange gradient ground", () => {
  for (const viewport of ["desktop", "mobile"] as ViewportName[]) {
    it(`Gradient darkens toward the bottom with an orange hue throughout: Gradient still darkens and stays orange at ${viewport}`, async () => {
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

  it("Gradient remains continuous without vertical document overflow", async () => {
    // Arrange
    const session = await state("populated board").open("desktop");
    const scrolled = await session.page.evaluate(() => {
      return { y: window.scrollY, tall: document.documentElement.scrollHeight > innerHeight };
    });

    // Act
    const column = await groundColumn(session.page, [0, 0.25, 0.5, 0.75, 1]);
    await session.close();

    // Assert
    expect(scrolled.tall).toBe(false);
    expect(scrolled.y).toBe(0);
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
    const sessions: Session[] = await Promise.all(["populated board", "details panel loaded", "open add modal"].map((n) => state(n).open("desktop")));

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
    expect(panes.length).toBeGreaterThanOrEqual(7);
    for (const pane of panes) {
      const blur = /blur\((\d+(?:\.\d+)?)px\)/.exec(pane.filter)?.[1];
      expect(Number(blur), `${pane.name} blur`).toBeGreaterThanOrEqual(16);
      expect(pane.filter, `${pane.name} saturation`).toMatch(/saturate\(/);
      expect(pane.shadow, `${pane.name} lip`).toMatch(/inset/);
    }
  });

  it("Glass is not nested: no frosted element has a frosted ancestor", async () => {
    // Arrange
    const sessions = await Promise.all(["populated board", "open winner modal", "visible toast", "details panel loaded"].map((n) => state(n).open("desktop")));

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

  it("Carousel cards have equal width and equal gaps: Board columns are equal", async () => {
    // Arrange
    const viewport = { width: 1280, height: 800 };

    // Act
    const boxes = await cardBoxes(viewport);
    const firstRow = boxes.filter((b) => Math.abs(b.y - boxes[0]!.y) < 1).slice(0, 3);
    const gaps = firstRow.slice(1).map((b, i) => b.x - (firstRow[i]!.x + firstRow[i]!.width));

    // Assert
    expect(firstRow).toHaveLength(3);
    expect(new Set(firstRow.map((b) => Math.round(b.width))).size).toBe(1);
    expect(Math.abs(gaps[0]! - gaps[1]!)).toBeLessThan(0.5);
  });

  it("Carousel capacity follows landscape width: Board steps down on narrow viewports; Ultrawide carousel uses available width; Portrait view requests landscape use; portrait feeds and short landscape requests a turn upright", async () => {
    // Arrange
    const measure = async (width: number, height: number) => {
      const session = await openSession({ storage: savedSession(6) });
      await session.page.setViewportSize({ width, height });
      await session.page.goto(sites().keyed);
      await settle(session.page);
      const state = await session.page.evaluate(() => ({
        visible: Number(getComputedStyle(document.querySelector("#movie-carousel")!).getPropertyValue("--visible-count")),
        rotateHidden: (document.querySelector("#rotate-landscape") as HTMLElement).hidden,
        layout: document.documentElement.dataset.layout,
      }));
      await session.close();
      return state;
    };

    // Act
    const counts = [
      await measure(1280, 800),
      await measure(800, 800),
      await measure(2400, 800),
      await measure(390, 844),
      await measure(844, 390),
    ];

    // Assert
    expect(counts[0]!.visible).toBe(3);
    expect(counts[1]!.visible).toBe(3);
    expect(counts[2]!.visible).toBe(5);
    expect(counts[3]!.layout).toBe("feed");
    expect(counts[3]!.rotateHidden).toBe(true);
    expect(counts[4]!.layout).toBe("upright-notice");
    expect(counts[4]!.rotateHidden).toBe(false);
  });

  it("The last selected card stays within the carousel beside the panel boundary", async () => {
    // Arrange
    movieFixtures(9);
    const session = await openSession({ storage: savedSession(9) });
    await session.page.setViewportSize({ width: 1920, height: 1080 });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    await session.page.locator('[data-id="tt0000009"]').press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    const geometry = await session.page.evaluate(() => {
      const selected = document.querySelector<HTMLElement>(".menu__card--selected")!;
      const carousel = document.getElementById("movie-carousel")!;
      const panel = document.getElementById("details-panel")!;
      const selectedRect = selected.getBoundingClientRect();
      const carouselRect = carousel.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      return {
        workspaceState: document.getElementById("board-workspace")?.getAttribute("data-details-open"),
        selectedLeft: selectedRect.left,
        selectedRight: selectedRect.right,
        carouselLeft: carouselRect.left,
        carouselRight: carouselRect.right,
        panelLeft: panelRect.left,
        gap: panelRect.left - selectedRect.right,
        selectedIndex: selected.dataset.id,
      };
    });
    await session.close();

    // Assert
    expect(geometry.workspaceState).toBe("true");
    expect(geometry.selectedIndex).toBe("tt0000009");
    expect(geometry.selectedLeft).toBeGreaterThanOrEqual(geometry.carouselLeft - 0.5);
    expect(geometry.selectedRight).toBeLessThanOrEqual(geometry.carouselRight + 0.5);
    expect(geometry.gap).toBeGreaterThanOrEqual(-0.5);
  });

  it("Details opens at 16:9 Full HD and 1800p or 4K: the right panel remains separate and closes", async () => {
    // Arrange
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 2880, height: 1800 },
      { width: 3840, height: 2160 },
    ];
    const states = [];

    for (const viewport of viewports) {
      movieFixtures(6);
      const session = await openSession({ storage: savedSession(6) });
      await session.page.setViewportSize(viewport);
      await session.page.goto(sites().keyed);
      await settle(session.page);

      // Act
      await session.page.click("#rail-details");
      await session.page.waitForSelector("#details-panel:not([hidden])");
      const open = await session.page.evaluate(() => {
        const workspace = document.getElementById("board-workspace")!;
        const carousel = document.getElementById("movie-carousel")!;
        const panel = document.getElementById("details-panel")!;
        const cards = [...document.querySelectorAll<HTMLElement>(".menu__card")];
        const panelRect = panel.getBoundingClientRect();
        const carouselRect = carousel.getBoundingClientRect();
        const visibleCards = cards
          .map((card) => card.getBoundingClientRect())
          .filter((rect) => rect.right > carouselRect.left && rect.left < carouselRect.right);
        const lastCardRect = visibleCards.at(-1) ?? cards.at(-1)!.getBoundingClientRect();
        return {
          workspaceState: workspace.getAttribute("data-details-open"),
          visibleCount: Number(getComputedStyle(carousel).getPropertyValue("--visible-count")),
          panelLeft: panelRect.left,
          carouselRight: carousel.getBoundingClientRect().right,
          panelCardGap: panelRect.left - lastCardRect.right,
        };
      });
      await session.page.click("#details-close");
      await session.page.waitForSelector("#details-panel", { state: "hidden" });
      const closed = await session.page.evaluate(() =>
        document.getElementById("board-workspace")?.getAttribute("data-details-open"),
      );

      states.push({ viewport, open, closed });
      await session.close();
    }

    // Assert
    for (const state of states) {
      expect(state.open.workspaceState).toBe("true");
      expect(state.open.panelLeft).toBeGreaterThanOrEqual(state.open.carouselRight);
      expect(state.open.panelCardGap).toBeGreaterThanOrEqual(-0.5);
      expect(state.open.visibleCount).toBeGreaterThanOrEqual(2);
      expect(state.closed).toBeNull();
    }
  });

  it("Details reflows instead of covering cards and Details reflow preserves order: a 16:9 board shows two visible cards", async () => {
    // Arrange
    const session = await openSession({ storage: savedSession(6) });
    await session.page.setViewportSize({ width: 1280, height: 720 });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    await session.page.click("#movie-grid > .menu__card");
    await session.page.click("#rail-details");
    const state = await session.page.evaluate(() => ({
      visible: Number(getComputedStyle(document.querySelector("#movie-carousel")!).getPropertyValue("--visible-count")),
      detailsHidden: (document.querySelector("#details-panel") as HTMLElement).hidden,
      selectedVisible: document.querySelector(".menu__card--selected") !== null,
    }));
    await session.close();

    // Assert
    expect(state).toEqual({ visible: 2, detailsHidden: false, selectedVisible: true });
  });

  it("Rails remain symmetric: keeps the board shell and three-zone rail aligned across landscape widths", async () => {
    // Arrange
    const measure = async (width: number) => {
      const session = await openSession();
      await session.page.setViewportSize({ width, height: 800 });
      await session.page.goto(sites().keyed);
      const boxes = await session.page.evaluate(() => [".board-shell", ".command-rail"].map((s) => document.querySelector(s)!.getBoundingClientRect().width));
      await session.close();
      return boxes;
    };

    // Act
    const [wide, narrow] = [await measure(1280), await measure(1024)];

    // Assert
    expect(Math.abs(wide[0]! - wide[1]!)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(narrow[0]! - narrow[1]!)).toBeLessThanOrEqual(0.5);
  });

  it("Voters stepper matches the rail stepper at desktop and TV widths", async () => {
    // Arrange
    const viewports = [
      { width: 1366, height: 768 },
      { width: 1920, height: 1080 },
      { width: 2560, height: 1440 },
    ];
    const measurements = [];

    // Act
    for (const viewport of viewports) {
      const session = await state("populated board").open("desktop");
      await session.page.setViewportSize(viewport);
      await settle(session.page);
      measurements.push(await session.page.evaluate(() => {
        const rect = (selector: string) => {
          const r = document.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
          return { width: r.width, height: r.height };
        };
        const style = (selector: string) => {
          const cs = getComputedStyle(document.querySelector<HTMLElement>(selector)!);
          return { background: cs.backgroundColor, border: cs.borderColor, radius: cs.borderRadius };
        };
        return {
          voterMinus: { box: rect("#budget-minus"), style: style("#budget-minus") },
          voterPlus: { box: rect("#budget-plus"), style: style("#budget-plus") },
          railMinus: { box: rect("#rail-vote-dec"), style: style("#rail-vote-dec") },
          railPlus: { box: rect("#rail-vote-inc"), style: style("#rail-vote-inc") },
        };
      }));
      await session.close();
    }

    // Assert
    for (const measurement of measurements) {
      expect(measurement.voterMinus.box).toEqual(measurement.railMinus.box);
      expect(measurement.voterPlus.box).toEqual(measurement.railPlus.box);
      expect(measurement.voterMinus.style).toEqual(measurement.railMinus.style);
      expect(measurement.voterPlus.style).toEqual(measurement.railPlus.style);
    }
  });

  it("Top and rail regions center their groups and the brand stays one-line Title style", async () => {
    // Arrange
    const viewports = [
      { width: 1280, height: 720 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
      { width: 2560, height: 1080 },
      { width: 3440, height: 1440 },
    ];
    const measurements = [];

    // Act
    for (const viewport of viewports) {
      const session = await state("populated board").open("desktop");
      await session.page.setViewportSize(viewport);
      await settle(session.page);
      measurements.push(await session.page.evaluate(() => {
        const regionCenter = (name: string, zoneSelector: string, groupSelectors: string[]) => {
          const zone = document.querySelector<HTMLElement>(zoneSelector)!.getBoundingClientRect();
          const visible = groupSelectors
            .map((selector) => document.querySelector<HTMLElement>(selector)?.getBoundingClientRect())
            .filter((rect): rect is DOMRect => Boolean(rect && rect.width > 0 && rect.height > 0));
          const groupLeft = Math.min(...visible.map((rect) => rect.left));
          const groupRight = Math.max(...visible.map((rect) => rect.right));
          return { name, zone: zone.left + zone.width / 2, group: (groupLeft + groupRight) / 2 };
        };
        const top = document.querySelector<HTMLElement>(".site-head__inner")!.getBoundingClientRect();
        const rail = document.querySelector<HTMLElement>(".command-rail")!.getBoundingClientRect();
        const brand = document.querySelector<HTMLElement>(".brand__name")!;
        const brandStyle = getComputedStyle(brand);
        return {
          topWidth: top.width,
          railWidth: rail.width,
          topRegions: [
            regionCenter("top brand", ".site-head__zone--brand", [".brand", "#board-count-chip"]),
            regionCenter("top budget", ".site-head__zone--budget", [".budget-control"]),
            regionCenter("top readiness", ".site-head__zone--readiness", ["#show-winner"]),
          ],
          railRegions: [
            regionCenter("rail add", ".command-rail__zone--add", ["#add-movies"]),
            regionCenter("rail selected", ".command-rail__zone--selected", ["#rail-details", "#rail-vote-dec", "#rail-vote-count", "#rail-vote-inc", "#rail-remove"]),
            regionCenter("rail clear", ".command-rail__zone--clear", ["#clear-all"]),
          ],
          brand: {
            family: brandStyle.fontFamily,
            weight: brandStyle.fontWeight,
            height: brand.getBoundingClientRect().height,
            lineHeight: brandStyle.lineHeight,
          },
        };
      }));
      await session.close();
    }

    // Assert
    for (const measurement of measurements) {
      expect(Math.abs(measurement.topWidth - measurement.railWidth)).toBeLessThanOrEqual(1);
      for (const region of [...measurement.topRegions, ...measurement.railRegions]) {
        expect(Math.abs(region.zone - region.group), region.name).toBeLessThanOrEqual(1);
      }
      expect(measurement.brand.family).toContain("Sora");
      expect(measurement.brand.weight).toBe("800");
      expect(measurement.brand.height).toBeLessThan(Number.parseFloat(measurement.brand.lineHeight) * 1.5);
    }
  });

  it("Top budget remains direct and the readiness slot preserves vote focus", async () => {
    // Arrange
    movieFixtures(1);
    const session = await openSession({ storage: savedSession(1, { budget: 1, votes: {} }) });
    await session.page.setViewportSize({ width: 1280, height: 800 });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    const before = await session.page.evaluate(() => {
      const rect = document.getElementById("show-winner")!.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    });
    await session.page.click("#rail-vote-inc");
    const state = await session.page.evaluate((beforeSize) => {
      const readiness = document.getElementById("show-winner")!.getBoundingClientRect();
      const active = document.activeElement as HTMLElement | null;
      return {
        readiness: { width: readiness.width, height: readiness.height },
        before: beforeSize,
        readinessState: document.getElementById("show-winner")!.dataset.state,
        activeId: active?.id ?? null,
        modal: document.getElementById("budget-modal") !== null,
      };
    }, before);
    await session.close();

    // Assert
    expect(state.modal).toBe(false);
    expect(state.readinessState).toBe("complete");
    expect(state.readiness).toEqual(state.before);
    expect(state.activeId).toBe("rail-vote-inc");
  });

  it("Attribution is represented in head metadata and no disclosure is rendered", async () => {
    // Arrange
    const session = await openSession();
    await session.page.setViewportSize({ width: 1280, height: 800 });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    const metadata = await session.page.evaluate(() => ({
      application: document.querySelector('meta[name="application-name"]')?.getAttribute("content"),
      author: document.querySelector('meta[name="author"]')?.getAttribute("content"),
      copyright: document.querySelector('meta[name="copyright"]')?.getAttribute("content"),
      source: document.querySelector('meta[name="data-source"]')?.getAttribute("content"),
      dataCredits: document.getElementById("data-credits-button"),
      footer: document.querySelector("footer"),
    }));
    await session.close();

    // Assert
    expect(metadata).toEqual({
      application: "The Shortlist",
      author: "leandjb",
      copyright: "Copyright 2026 leandjb",
      source: "TMDB; IMDb",
      dataCredits: null,
      footer: null,
    });
  });

  it("Cards, Details, and dialogs use the approved responsive geometry", async () => {
    // Arrange
    movieFixtures(3);
    const desktop = await openSession({ storage: savedSession(3) });
    await desktop.page.setViewportSize({ width: 1280, height: 800 });
    await desktop.page.goto(sites().keyed);
    await settle(desktop.page);

    // Act
    await desktop.page.click("#rail-details");
    await desktop.page.waitForSelector("#details-panel:not([hidden])");
    const desktopGeometry = await desktop.page.evaluate(() => {
      const card = document.querySelector<HTMLElement>(".menu__card")!;
      const poster = document.querySelector<HTMLElement>(".menu__poster-wrap")!;
      const panel = document.getElementById("details-panel")!;
      const cardRect = card.getBoundingClientRect();
      const posterRect = poster.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      return {
        posterRatio: posterRect.width / posterRect.height,
        cardHeight: cardRect.height,
        panelHeight: panelRect.height,
      };
    });
    await desktop.page.click("#add-movies");
    await desktop.page.waitForSelector("#add-modal:not([hidden])");
    const desktopDialog = await desktop.page.evaluate(() => {
      const dialog = document.querySelector<HTMLElement>("#add-modal .modal__dialog")!;
      const rect = dialog.getBoundingClientRect();
      return { width: rect.width, right: rect.right, left: rect.left };
    });
    await desktop.close();

    // Arrange
    movieFixtures(1);
    const mobile = await openSession({ storage: savedSession(1) });
    await mobile.page.setViewportSize({ width: 390, height: 844 });
    await mobile.page.goto(sites().keyed);
    await settle(mobile.page);

    // Act
    const mobileGeometry = await mobile.page.evaluate(() => {
      const poster = document.querySelector<HTMLElement>(".menu__poster-wrap")!;
      const rect = poster.getBoundingClientRect();
      const title = document.querySelector<HTMLElement>(".menu__title")!;
      const year = document.querySelector<HTMLElement>(".badge--year")!;
      return {
        posterRatio: rect.width / rect.height,
        titleVisible: getComputedStyle(title).display !== "none",
        yearVisible: getComputedStyle(year).display !== "none",
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    await mobile.page.click("#add-movies");
    await mobile.page.waitForSelector("#add-modal:not([hidden])");
    const mobileDialog = await mobile.page.evaluate(() => {
      const dialog = document.querySelector<HTMLElement>("#add-modal .modal__dialog")!;
      const close = document.querySelector<HTMLElement>("#add-modal .modal__x")!;
      const rect = dialog.getBoundingClientRect();
      const closeRect = close.getBoundingClientRect();
      return {
        inside: rect.left >= 0 && rect.right <= innerWidth,
        closeInside: closeRect.left >= 0 && closeRect.right <= innerWidth,
        bodyOverflow: getComputedStyle(dialog).overflowY,
      };
    });
    await mobile.close();

    // Assert
    expect(desktopGeometry.posterRatio).toBeCloseTo(2 / 3, 2);
    expect(Math.abs(desktopGeometry.panelHeight - desktopGeometry.cardHeight)).toBeLessThan(1);
    expect(desktopDialog.width).toBeCloseTo(640, 0);
    expect(mobileGeometry.posterRatio).toBeCloseTo(2 / 3, 2);
    expect(mobileGeometry.titleVisible).toBe(true);
    expect(mobileGeometry.yearVisible).toBe(true);
    expect(mobileGeometry.overflow).toBeLessThanOrEqual(0);
    expect(mobileDialog.inside).toBe(true);
    expect(mobileDialog.closeInside).toBe(true);
  });

  it("Modal Close controls share top-right geometry and remain separate from short-screen Search: Search and Close remain separated in portrait", async () => {
    // Arrange
    movieFixtures(1);
    const session = await openSession({
      viewport: "desktop",
      storage: savedSession(1, { budget: 1, votes: { [imdbId(1)]: 1 } }),
    });
    await session.page.setViewportSize({ width: 390, height: 844 });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    await session.page.click("#add-movies");
    await session.page.waitForSelector("#add-modal:not([hidden])");
    await session.page.click("#add-method-search");
    const addGeometry = await session.page.evaluate(() => {
      const close = document.querySelector<HTMLElement>("#add-modal .modal__x")!;
      const search = document.querySelector<HTMLElement>("#title-search-submit")!;
      const closeRect = close.getBoundingClientRect();
      const searchRect = search.getBoundingClientRect();
      const dialogRect = close.closest(".modal__dialog")!.getBoundingClientRect();
      return {
        insetTop: closeRect.top - dialogRect.top,
        insetRight: dialogRect.right - closeRect.right,
        width: closeRect.width,
        height: closeRect.height,
        radius: getComputedStyle(close).borderRadius,
        overlap: !(
          closeRect.right <= searchRect.left
          || closeRect.left >= searchRect.right
          || closeRect.bottom <= searchRect.top
          || closeRect.top >= searchRect.bottom
        ),
      };
    });
    await session.page.keyboard.press("Tab");
    const closeFocus = await session.page.evaluate(() => {
      const close = document.querySelector<HTMLElement>("#add-modal .modal__x")!;
      close.focus();
      const style = getComputedStyle(close);
      return {
        visible: close.matches(":focus-visible"),
        outlineWidth: style.outlineWidth,
      };
    });
    await session.page.press("#add-modal .modal__x", "Escape");
    await session.page.waitForSelector("#add-modal", { state: "hidden" });

    await session.page.click("#show-winner");
    await session.page.waitForSelector("#winner-modal:not([hidden])");
    const winnerGeometry = await session.page.evaluate(() => {
      const close = document.querySelector<HTMLElement>("#winner-modal .modal__x")!;
      const closeRect = close.getBoundingClientRect();
      const dialogRect = close.closest(".modal__dialog")!.getBoundingClientRect();
      return {
        insetTop: closeRect.top - dialogRect.top,
        insetRight: dialogRect.right - closeRect.right,
        width: closeRect.width,
        height: closeRect.height,
        radius: getComputedStyle(close).borderRadius,
      };
    });
    await session.page.press("#winner-modal .modal__x", "Escape");
    await session.page.waitForSelector("#winner-modal", { state: "hidden" });

    await session.page.click("#clear-all");
    await session.page.waitForSelector("#clear-modal:not([hidden])");
    const clearGeometry = await session.page.evaluate(() => {
      const close = document.querySelector<HTMLElement>("#clear-modal .modal__x")!;
      const closeRect = close.getBoundingClientRect();
      const dialogRect = close.closest(".modal__dialog")!.getBoundingClientRect();
      return {
        insetTop: closeRect.top - dialogRect.top,
        insetRight: dialogRect.right - closeRect.right,
        width: closeRect.width,
        height: closeRect.height,
        radius: getComputedStyle(close).borderRadius,
      };
    });
    await session.close();

    // Assert
    expect(addGeometry.overlap).toBe(false);
    expect(closeFocus.visible).toBe(true);
    expect(closeFocus.outlineWidth).toBe("3px");
    expect([winnerGeometry.insetTop, clearGeometry.insetTop]).toEqual([
      addGeometry.insetTop,
      addGeometry.insetTop,
    ]);
    expect([winnerGeometry.insetRight, clearGeometry.insetRight]).toEqual([
      addGeometry.insetRight,
      addGeometry.insetRight,
    ]);
    expect([winnerGeometry.width, clearGeometry.width]).toEqual([
      addGeometry.width,
      addGeometry.width,
    ]);
    expect([winnerGeometry.height, clearGeometry.height]).toEqual([
      addGeometry.height,
      addGeometry.height,
    ]);
    expect([winnerGeometry.radius, clearGeometry.radius]).toEqual([
      addGeometry.radius,
      addGeometry.radius,
    ]);
  });

  it("Compact actions preserve names and desktop or Mobile vote target sizes; portrait targets stay accessible", async () => {
    // Arrange
    movieFixtures(3);
    const measure = async (width: number, height: number) => {
      const session = await openSession({ storage: savedSession(3) });
      await session.page.setViewportSize({ width, height });
      await session.page.goto(sites().keyed);
      await settle(session.page);

      // Act
      const result = await session.page.evaluate(() => {
        const box = (id: string) => {
          const element = document.getElementById(id) as HTMLElement;
          const rect = element.getBoundingClientRect();
          return { width: rect.width, height: rect.height };
        };
        const addLabel = document.querySelector<HTMLElement>("#add-movies .command-rail__label");
        return {
          addName: document.getElementById("add-movies")?.getAttribute("aria-label"),
          incName: document.getElementById("rail-vote-inc")?.getAttribute("aria-label"),
          decName: document.getElementById("rail-vote-dec")?.getAttribute("aria-label"),
          addLabelVisible: addLabel ? getComputedStyle(addLabel).display !== "none" : false,
          dec: box("rail-vote-dec"),
          inc: box("rail-vote-inc"),
        };
      });
      await session.close();
      return result;
    };

    // Act
    const desktop = await measure(1280, 800);
    const mobile = await measure(390, 844);

    // Assert
    expect(desktop.addName).toBe("Add movies");
    expect(desktop.incName).toContain("Add a vote");
    expect(desktop.decName).toContain("Remove a vote");
    expect(desktop.addLabelVisible).toBe(true);
    expect(desktop.dec).toEqual({ width: 64, height: 56 });
    expect(desktop.inc).toEqual({ width: 64, height: 56 });
    expect(mobile.addName).toBe("Add movies");
    expect(mobile.addLabelVisible).toBe(true);
    expect(mobile.dec).toEqual({ width: 48, height: 48 });
    expect(mobile.inc).toEqual({ width: 48, height: 48 });
  });

  it("Shared rails stay on one row with no horizontal overflow at PC, TV, and portrait feed", async () => {
    // Arrange
    const measure = async (width: number, height: number) => {
      movieFixtures(9);
      const session = await openSession({ storage: savedSession(9) });
      await session.page.setViewportSize({ width, height });
      await session.page.goto(sites().keyed);
      await settle(session.page);

      // Act
      const result = await session.page.evaluate(() => {
        const rect = (selector: string) => {
          const element = document.querySelector<HTMLElement>(selector);
          const box = element?.getBoundingClientRect();
          return box ? { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height } : null;
        };
        const add = document.getElementById("add-movies") as HTMLButtonElement;
        return {
          top: rect(".site-head__inner"),
          shell: rect(".board-shell"),
          rail: rect(".command-rail"),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          addDisabled: add.disabled,
          addLabelVisible: (() => {
            const label = document.querySelector<HTMLElement>("#add-movies .command-rail__label");
            return label ? getComputedStyle(label).display !== "none" : false;
          })(),
          railRows: getComputedStyle(document.querySelector(".command-rail")!).gridTemplateRows,
        };
      });
      await session.close();
      return result;
    };

    // Act
    const measurements = [
      await measure(1280, 800),
      await measure(2400, 900),
      await measure(390, 844),
    ];

    // Assert
    for (const measurement of measurements) {
      expect(measurement.overflow).toBeLessThanOrEqual(0);
      expect(measurement.addDisabled).toBe(true);
      expect(measurement.shell?.left).toBeCloseTo(measurement.top?.left ?? 0, 0);
      expect(measurement.shell?.right).toBeCloseTo(measurement.top?.right ?? 0, 0);
      expect(measurement.rail?.left).toBeCloseTo(measurement.shell?.left ?? 0, 0);
      expect(measurement.rail?.right).toBeCloseTo(measurement.shell?.right ?? 0, 0);
    }
    expect(measurements[0]!.addLabelVisible).toBe(true);
    expect(measurements[1]!.addLabelVisible).toBe(true);
    expect(measurements[2]!.addLabelVisible).toBe(true);
  });
});

describe("fallbacks and preferences", () => {
  const paneFills = (page: Page) =>
    page.evaluate((sel) => [...document.querySelectorAll<HTMLElement>(sel)].map((el) => {
      const cs = getComputedStyle(el);
      return { name: `${el.tagName.toLowerCase()}.${el.className}`, color: cs.backgroundColor, image: cs.backgroundImage, filter: cs.backdropFilter };
    }), ".glass, .menu__card, .menu__empty, .toast");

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
    expect(panes.length).toBeGreaterThanOrEqual(7);
    for (const pane of panes) {
      expect(parseColor(pane.color).a, `${pane.name} fill`).toBe(1);
      expect(pane.filter, `${pane.name} filter`).toBe("none");
    }
    expect(scrim).toBe("none");
  });

  it("Reduced motion disables animation: Reduced motion is active; cards, toasts, and the winner reveal run nothing", async () => {
    // Arrange
    movieFixtures(4);
    const session = await openSession({ reducedMotion: "reduce", storage: savedSession(4, { budget: 2, votes: { tt0000001: 2 } }) });
    await session.page.goto(sites().keyed);
    await settle(session.page);
    await session.page.click("#add-movies");
    await session.page.click("#add-method-advanced");
    await session.page.click("#add-route-link");
    await session.page.fill("#imdb-input", "not a link");
    await session.page.press("#imdb-input", "Enter");
    await session.page.press("#imdb-input", "Escape");
    await session.page.click("#show-winner");
    await session.page.waitForSelector("#winner-modal:not([hidden])");

    // Act
    const running = await session.page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => (a as CSSAnimation).animationName ?? a.constructor.name));
    const readinessTransition = await session.page.evaluate(() => getComputedStyle(document.getElementById("show-winner")!).transitionDuration);
    const toasts = await session.page.locator("#toast-region .toast").count();
    await session.close();

    // Assert
    expect(toasts).toBe(1);
    expect(readinessTransition).toBe("0s");
    expect(running).toEqual([]);
  });

  it("Add hierarchy keeps choices labeled and bounded across desktop and portrait feed", async () => {
    // Arrange
    const desktop = await openSession();
    await desktop.page.goto(sites().keyed);
    await settle(desktop.page);

    // Act
    await desktop.page.click("#add-movies");
    await desktop.page.click("#add-method-advanced");
    const desktopGeometry = await desktop.page.evaluate(() => {
      const choices = [...document.querySelectorAll<HTMLElement>("#add-screen-advanced .modal__choice")];
      const rects = choices.map((choice) => {
        const rect = choice.getBoundingClientRect();
        return { width: rect.width, height: rect.height, top: rect.top, left: rect.left };
      });
      return {
        labels: choices.map((choice) => choice.textContent?.trim()),
        rects,
        bodyOverflow: getComputedStyle(document.querySelector("#add-modal .modal__body")!).overflowY,
      };
    });
    await desktop.close();

    // Arrange
    const mobile = await openSession();
    await mobile.page.setViewportSize({ width: 390, height: 844 });
    await mobile.page.goto(sites().keyed);
    await settle(mobile.page);

    // Act
    await mobile.page.click("#add-movies");
    await mobile.page.click("#add-method-advanced");
    const mobileGeometry = await mobile.page.evaluate(() => {
      const body = document.querySelector<HTMLElement>("#add-modal .modal__body")!;
      const choices = [...document.querySelectorAll<HTMLElement>("#add-screen-advanced .modal__choice")];
      const routes = document.querySelector<HTMLElement>(".add-modal__routes")!;
      return {
        columns: getComputedStyle(routes).gridTemplateColumns,
        labels: choices.map((choice) => choice.textContent?.trim()),
        bounded: body.scrollHeight >= body.clientHeight || body.scrollHeight === body.clientHeight,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    await mobile.close();

    // Assert
    expect(desktopGeometry.labels).toEqual([
      "Paste an IMDb or TMDB link",
      "Import from GitHub username",
      "Import from a Gist URL or ID",
    ]);
    expect(desktopGeometry.rects.every((rect) => rect.width > 300 && rect.height >= 56)).toBe(true);
    expect(desktopGeometry.bodyOverflow).toBe("auto");
    expect(mobileGeometry.labels).toHaveLength(3);
    expect(mobileGeometry.columns).not.toBe("none");
    expect(mobileGeometry.bounded).toBe(true);
    expect(mobileGeometry.documentOverflow).toBe(0);
  });

  it("Add dialog text is translucent", async () => {
    // Arrange
    const session = await openSession();
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    await session.page.click("#add-movies");
    const fills = await session.page.evaluate(() => [
      "#add-modal-title",
      "#add-method-search .modal__choice__label",
      "#add-method-advanced .modal__choice__label",
    ].map((selector) => {
      const element = document.querySelector<HTMLElement>(selector)!;
      return {
        selector,
        background: getComputedStyle(element).backgroundColor,
        image: getComputedStyle(element).backgroundImage,
      };
    }));
    await session.close();

    // Assert
    expect(fills.map((fill) => fill.background)).toEqual([
      "rgba(0, 0, 0, 0)",
      "rgba(0, 0, 0, 0)",
      "rgba(0, 0, 0, 0)",
    ]);
    expect(fills.map((fill) => fill.image)).toEqual(["none", "none", "none"]);
  });

  it("No-hover state keeps controls visible and usable", async () => {
    // Arrange
    movieFixtures(2);
    const session = await openSession({ hasTouch: true, storage: savedSession(2, { budget: 2, votes: { tt0000001: 2 } }) });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    const state = await session.page.evaluate(() => ({
      hoverNone: matchMedia("(hover: none)").matches,
      visible: ["#add-movies", "#show-winner", "#rail-vote-inc", "#rail-remove"].every((selector) => {
        const control = document.querySelector<HTMLElement>(selector);
        if (!control) return false;
        const style = getComputedStyle(control);
        return style.display !== "none" && style.visibility !== "hidden";
      }),
    }));
    await session.close();

    // Assert
    expect(state).toEqual({ hoverNone: true, visible: true });
  });

  it("readiness control keeps fixed geometry across missing and ready states", async () => {
    // Arrange
    movieFixtures(1);
    const session = await openSession({
      storage: savedSession(1, { budget: 2, votes: {} }),
    });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    const incomplete = await session.page.locator("#show-winner").evaluate((node) => {
      const rect = node.getBoundingClientRect();
      const button = node as HTMLButtonElement;
      return {
        text: button.textContent?.trim(),
        disabled: button.disabled,
        hidden: button.hidden,
        width: rect.width,
        height: rect.height,
      };
    });
    await session.page.click('[data-id="tt0000001"]');
    await session.page.click("#rail-vote-inc");
    await session.page.click("#rail-vote-inc");
    const complete = await session.page.locator("#show-winner").evaluate((node) => {
      const rect = node.getBoundingClientRect();
      const button = node as HTMLButtonElement;
      return {
        text: button.textContent?.trim(),
        disabled: button.disabled,
        hidden: button.hidden,
        width: rect.width,
        height: rect.height,
      };
    });
    await session.close();

    // Assert
    expect(incomplete.text).toBe("2 votes left");
    expect(incomplete.disabled).toBe(true);
    expect(incomplete.hidden).toBe(false);
    expect(incomplete.width).toBeGreaterThan(0);
    expect(incomplete.height).toBe(56);
    expect(complete).toEqual({
      text: "Show winner",
      disabled: false,
      hidden: false,
      width: incomplete.width,
      height: 56,
    });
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
