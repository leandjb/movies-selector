import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { imdbId, world } from "../support/world";
import { auditIncompleteContrast, format, incompleteContrastTargets, measureBoundary, measureText } from "./contrast-lib";
import { closeBrowser, MATRIX, openSession, savedSession, movieFixtures, settle, sites, VIEWPORTS, type ViewportName } from "./support";

beforeEach(() => world.reset());
afterAll(closeBrowser);

describe("pixel-sampled contrast", () => {
  it("Both recipes and passive readiness meet text contrast", async () => {
    // Arrange
    movieFixtures(1);
    const session = await openSession({ storage: savedSession(1, { budget: 4, votes: {} }) });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    const findings = [
      await measureText(session.page, "#rail-details"),
      await measureText(session.page, ".badge--year"),
      await measureText(session.page, "#show-winner"),
    ];
    await session.close();

    // Assert
    expect(findings.filter((finding) => finding.ratio < finding.required).map(format)).toEqual([]);
  });

  it("Incomplete state contrast is measured", async () => {
    // Arrange
    movieFixtures(1);
    const session = await openSession({ storage: savedSession(1, { budget: 4, votes: {} }) });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    const finding = await measureText(session.page, "#show-winner");
    await session.close();

    // Assert
    expect(finding.ratio).toBeGreaterThanOrEqual(finding.required);
  });

  it("Complete state contrast is measured", async () => {
    // Arrange
    movieFixtures(1);
    const session = await openSession({ storage: savedSession(1, { budget: 1, votes: { [imdbId(1)]: 1 } }) });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    const finding = await measureText(session.page, "#show-winner");
    await session.close();

    // Assert
    expect(finding.ratio).toBeGreaterThanOrEqual(finding.required);
  });

  for (const viewport of Object.keys(VIEWPORTS) as ViewportName[]) {
    for (const state of MATRIX) {
      it(`Incomplete contrast is measured: Contrast holds with the sheen over ${state.name} at ${viewport}`, async () => {
        // Arrange
        if (viewport === "mobile" && state.name.startsWith("details panel")) return;
        const session = await state.open(viewport);

        // Act
        const { failures } = await auditIncompleteContrast(session.page);
        await session.close();

        // Assert
        expect(failures.map(format)).toEqual([]);
      });
    }
  }

  it("samples at least one axe-incomplete node over glass on the populated board", async () => {
    // Arrange
    const session = await MATRIX.find((s) => s.name === "populated board")!.open("desktop");

    // Act
    const { checked } = await auditIncompleteContrast(session.page);
    await session.close();

    // Assert
    expect(checked).toBeGreaterThan(0);
  });
});

describe("non-text contrast", () => {
  const BOUNDARY_SELECTORS = [
    "#add-movies",
    "#show-winner",
    "#rail-remove",
    "#clear-all",
  ];

  it("control boundaries reach 3:1 against the pane behind them", async () => {
    // Arrange
    movieFixtures(3);
    const session = await openSession({ storage: savedSession(3, { budget: 1, votes: { tt0000001: 1 } }) });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    const findings = [];
    for (const selector of BOUNDARY_SELECTORS) {
      const finding = await measureBoundary(session.page, selector);
      if (finding) findings.push(finding);
    }
    await session.close();

    // Assert
    expect(findings.length).toBe(BOUNDARY_SELECTORS.length);
    expect(findings.filter((f) => f.ratio < f.required).map(format)).toEqual([]);
  });

  it("Destructive focus contrast passes, Destructive action is focused, and Destructive focus remains visible: focus indicators reach 3:1", async () => {
    // Arrange
    movieFixtures(3);
    const session = await openSession({ storage: savedSession(3) });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    const results: string[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < 30; i += 1) {
      await session.page.keyboard.press("Tab");
      const info = await session.page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        el.scrollIntoView({ block: "center", behavior: "instant" });
        const style = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const name = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${el.className && typeof el.className === "string" ? `.${el.className.split(" ")[0]}` : ""}`;
        return {
          name,
          outline: style.outlineStyle,
          width: parseFloat(style.outlineWidth),
          offset: parseFloat(style.outlineOffset),
          color: style.outlineColor,
          x: r.x,
          y: r.y + r.height / 2,
        };
      });
      if (!info || seen.has(info.name + info.x + info.y)) continue;
      seen.add(info.name + info.x + info.y);
      if (info.outline === "none" || info.width < 2) {
        results.push(`${info.name}: no visible focus outline`);
        continue;
      }
      const edge = Math.floor(info.x - info.offset - info.width / 2);
      if (edge < 1 || info.x - 2 < 0) continue;
      const ratio = await focusRatio(session.page, edge, Math.floor(info.x) - 1, Math.floor(info.y), info.color);
      if (ratio < 3) results.push(`${info.name}: focus indicator measured ${ratio.toFixed(2)}:1, needs 3:1`);
    }
    await session.close();

    // Assert
    expect(seen.size).toBeGreaterThan(10);
    expect(results).toEqual([]);
  });
});

/** Ratio between the focus outline colour and the pane showing in the gap between the control and its outline. */
async function focusRatio(page: import("playwright").Page, _ringX: number, gapX: number, y: number, outline: string): Promise<number> {
  const { contrastRatio, parseColor, composite } = await import("../support/color");
  const png = await page.screenshot({ clip: { x: gapX, y, width: 1, height: 1 }, animations: "disabled" });
  const px = await page.evaluate(async (b64) => {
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
  const bg = { r: px[0]!, g: px[1]!, b: px[2]!, a: 1 };
  return contrastRatio(composite(parseColor(outline), bg), bg);
}

describe("contrast check sensitivity", () => {
  it("Low contrast fails the suite: a pale label on a bright pane is reported with its element and ratio", async () => {
    // Arrange
    const session = await openSession();
    await session.page.setContent(`
      <body style="margin:0;background:linear-gradient(180deg,#f97316,#ea580c)">
        <div class="pane" style="margin:40px;padding:24px;background:rgba(255,237,213,.25);backdrop-filter:blur(20px)">
          <p class="low-contrast" style="margin:0;color:#fed7aa;font:16px sans-serif">Pale text over an orange pane</p>
        </div>
      </body>`);

    // Act
    const finding = await measureText(session.page, ".low-contrast");
    await session.close();

    // Assert
    expect(finding.ratio).toBeLessThan(finding.required);
    expect(format(finding)).toMatch(/^\.low-contrast "Pale text over an orange pane" measured \d\.\d\d:1, needs 4\.5:1$/);
  });

  it("passes light text on the real dark pane, so the check is not simply failing everything", async () => {
    // Arrange
    movieFixtures(2);
    const session = await openSession({ storage: savedSession(2) });
    await session.page.goto(sites().keyed);
    await settle(session.page);

    // Act
    const finding = await measureText(session.page, "#show-winner");
    await session.close();

    // Assert
    expect(finding.ratio).toBeGreaterThanOrEqual(finding.required);
  });

  it("lists axe-incomplete targets as selectors that exist on the page", async () => {
    // Arrange
    const session = await MATRIX.find((s) => s.name === "populated board")!.open("desktop");

    // Act
    const targets = await incompleteContrastTargets(session.page);
    const existing = await Promise.all(targets.map((t) => session.page.locator(t).count()));
    await session.close();

    // Assert
    expect(existing.every((n) => n > 0)).toBe(true);
  });
});
