import type { Page } from "playwright";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { world } from "../support/world";
import { luminance } from "../support/color";
import { auditIncompleteContrast, format } from "./contrast-lib";
import { disableBackdropFilters, groundRow, proveBlur } from "./glass-lib";
import { parseColor } from "../support/color";
import { closeBrowser, MATRIX, movieFixtures, openSession, settle, sites, VIEWPORTS, type Session, type ViewportName } from "./support";

beforeEach(() => world.reset());
afterAll(closeBrowser);

/** Every kind of pane: where to find it, and the page state that shows it. */
const PANE_KINDS = [
  { name: "navbar", state: "populated board", selector: ".site-head__inner" },
  { name: "command rail", state: "populated board", selector: ".command-rail" },
  { name: "movie card", state: "populated board", selector: ".menu__card" },
  { name: "modal dialog", state: "open add modal", selector: ".modal__dialog" },
  { name: "toast", state: "visible toast", selector: ".toast" },
  { name: "details panel", state: "details panel loaded", selector: ".details-panel" },
] as const;

const open = (name: string, viewport: ViewportName): Promise<Session> => MATRIX.find((s) => s.name === name)!.open(viewport);

const backdropOf = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const el = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0)!;
    const cs = getComputedStyle(el);
    return cs.backdropFilter || cs.getPropertyValue("-webkit-backdrop-filter");
  }, selector);

const blurOf = (filter: string): number => Number(/blur\((\d+(?:\.\d+)?)px\)/.exec(filter)?.[1] ?? 0);

describe("every pane kind blurs what is behind it", () => {
  for (const viewport of Object.keys(VIEWPORTS) as ViewportName[]) {
    for (const kind of PANE_KINDS) {
      it(`Computed backdrop filter is set on every pane kind: ${kind.name} at ${viewport}`, async () => {
        if (viewport === "mobile" && ["navbar", "command rail", "movie card"].includes(kind.name)) return;
        if (viewport === "mobile" && kind.name === "details panel") return;
        // Arrange
        const session = await open(kind.state, viewport);

        // Act
        const filter = await backdropOf(session.page, kind.selector);
        await session.close();

        // Assert
        expect(filter).not.toBe("none");
        expect(blurOf(filter)).toBeGreaterThanOrEqual(16);
      });

      it(`A sharp edge is softened behind a pane: ${kind.name} at ${viewport}`, async () => {
        if (viewport === "mobile" && ["navbar", "board status", "command rail", "movie card"].includes(kind.name)) return;
        if (viewport === "mobile" && kind.name === "details panel") return;
        // Arrange
        const session = await open(kind.state, viewport);
        if (kind.name === "toast") await session.page.waitForTimeout(300);

        // Act
        const proof = await proveBlur(session.page, kind.selector);
        await session.close();

        // Assert
        expect(proof.raw, `${kind.name}: the raw edge is sharp`).toBeLessThanOrEqual(3);
        expect(proof.behind, `${kind.name}: the edge behind the pane`).toBeGreaterThanOrEqual(16);
        if (proof.outside !== null) expect(proof.outside, `${kind.name}: the edge beside the pane`).toBeLessThanOrEqual(3);
      });
    }
  }

  it("Computed backdrop filter is set on every pane kind: movie cards during and after their entrance animation", async () => {
    // Arrange
    movieFixtures(3);
    const session = await openSession({});
    await session.page.goto(sites().keyed);
    await settle(session.page);
    await session.page.click("#add-movies");
    await session.page.click("#add-method-advanced");
    await session.page.click("#add-route-link");
    await session.page.fill("#imdb-input", "https://www.imdb.com/title/tt0000001/");

    // Act
    await session.page.press("#imdb-input", "Enter");
    const during = await session.page.evaluate(() => {
      const card = document.querySelector<HTMLElement>(".menu__card")!;
      return {
        animating: card.getAnimations().some((a) => a.playState === "running"),
        filter: getComputedStyle(card).backdropFilter,
      };
    });
    await session.page.evaluate(() => Promise.all(document.querySelector(".menu__card")!.getAnimations().map((a) => a.finished)));
    const after = await backdropOf(session.page, ".menu__card");
    await session.close();

    // Assert
    expect(during.animating).toBe(true);
    expect(blurOf(during.filter)).toBeGreaterThanOrEqual(16);
    expect(blurOf(after)).toBeGreaterThanOrEqual(16);
  });

  it("Cards blur in the grid: every card of a full board passes the pixel proof", async () => {
    // Arrange
    const session = await open("populated board", "desktop");
    const count = await session.page.locator(".menu__card").count();
    const proofs = [];

    // Act
    for (let i = 0; i < count; i += 1) {
      await session.page.evaluate((n) => {
        const cards = [...document.querySelectorAll<HTMLElement>(".menu__card")];
        cards.forEach((c, idx) => c.setAttribute("data-proof", idx === n ? "yes" : "no"));
      }, i);
      proofs.push(await proveBlur(session.page, '.menu__card[data-proof="yes"]'));
    }
    await session.close();

    // Assert
    expect(count).toBe(6);
    expect(proofs.map((p) => p.behind).filter((b) => !(b >= 16))).toEqual([]);
  });
});

describe("the ground gives the glass something to refract", () => {
  for (const viewport of Object.keys(VIEWPORTS) as ViewportName[]) {
    it(`Ground has local variation: luminance changes along one line with no pane in the way at ${viewport}`, async () => {
      // Arrange
      const session = await open("populated board", viewport);

      // Act
      const samples = await groundRow(session.page, 0.5, 12);
      await session.close();

      // Assert
      const lums = samples.map(luminance);
      expect(Math.max(...lums) - Math.min(...lums)).toBeGreaterThan(0.01);
    });
  }
});

describe("panes carry a specular sheen", () => {
  for (const kind of PANE_KINDS) {
    it(`Sheen is present on every pane kind with exactly one backdrop filter: ${kind.name}`, async () => {
      // Arrange
      const session = await open(kind.state, "desktop");

      // Act
      const pane = await session.page.evaluate((sel) => {
        const el = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0)!;
        const cs = getComputedStyle(el);
        const pseudo = (which: "::before" | "::after") => {
          const p = getComputedStyle(el, which);
          return p.content !== "none" && p.backdropFilter !== "none";
        };
        return {
          image: cs.backgroundImage,
          filter: cs.backdropFilter,
          pseudoFilters: [pseudo("::before"), pseudo("::after")].filter(Boolean).length,
          glassAncestors: [...(function* () { for (let a = el.parentElement; a; a = a.parentElement) yield a; })()].filter((a) => a.matches(".glass, .menu__card, .menu__empty, .toast")).length,
        };
      }, kind.selector);
      await session.close();

      // Assert
      expect(pane.image.match(/linear-gradient\(/g)?.length, `${kind.name} gradient layers`).toBe(2);
      expect(pane.image).toMatch(/135deg/);
      expect(pane.filter).not.toBe("none");
      expect(pane.pseudoFilters).toBe(0);
      expect(pane.glassAncestors).toBe(0);
    });
  }
});

describe("opaque fallbacks are unchanged by the glass upgrade", () => {
  const fill = (page: Page, selector: string) =>
    page.evaluate((sel) => {
      const el = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0)!;
      const cs = getComputedStyle(el);
      return { color: cs.backgroundColor, image: cs.backgroundImage, filter: cs.backdropFilter };
    }, selector);

  for (const kind of PANE_KINDS) {
    it(`No backdrop-filter support stays opaque: Fallback fill is opaque for the ${kind.name}`, async () => {
      // Arrange
      const session = await open(kind.state, "desktop");
      const forced = await disableBackdropFilters(session.page);

      // Act
      const pane = await fill(session.page, kind.selector);
      const { failures } = await auditIncompleteContrast(session.page);
      await session.close();

      // Assert
      expect(forced).toBeGreaterThan(0);
      expect(parseColor(pane.color).a).toBe(1);
      expect(pane.image).toBe("none");
      expect(pane.filter).toBe("none");
      expect(failures.map(format)).toEqual([]);
    });

    it(`Reduced transparency stays opaque: ${kind.name}`, async () => {
      // Arrange
      const session = await open(kind.state, "desktop");
      const cdp = await session.context.newCDPSession(session.page);
      await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });

      // Act
      const matches = await session.page.evaluate(() => matchMedia("(prefers-reduced-transparency: reduce)").matches);
      const pane = await fill(session.page, kind.selector);
      const { failures } = await auditIncompleteContrast(session.page);
      await session.close();

      // Assert
      expect(matches).toBe(true);
      expect(parseColor(pane.color).a).toBe(1);
      expect(pane.image).toBe("none");
      expect(pane.filter).toBe("none");
      expect(failures.map(format)).toEqual([]);
    });
  }
});
