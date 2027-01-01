import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { world } from "../support/world";
import {
  GEOMETRY_VIEWPORTS,
  closeBrowser,
  movieFixtures,
  openSession,
  savedSession,
  settle,
  sites,
  type Session,
} from "./support";
import { imdbId } from "../support/world";

afterAll(closeBrowser);

const MATRIX = GEOMETRY_VIEWPORTS;
const PORTRAIT_VIEWPORTS = [
  { width: 360, height: 560 },
  { width: 360, height: 640 },
  { width: 390, height: 700 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 820, height: 1180 },
  { width: 1024, height: 1366 },
] as const;

beforeEach(() => world.reset());

const recordedRegions = JSON.parse(
  JSON.parse(
    readFileSync(
      join(process.cwd(), "tests/fixtures/e2e/api-themoviedb-org-3-watch-providers-regions-d3d2a898.json"),
      "utf8",
    ),
  ).body,
).results as { iso_3166_1: string; english_name: string }[];

interface Geometry {
  shell: { width: number; height: number; top: number; bottom: number };
  card: { width: number; height: number; top: number; bottom: number };
  row: { width: number; height: number; top: number; bottom: number };
  workspace: { width: number; height: number; top: number; bottom: number };
  rail: { width: number; height: number; top: number; bottom: number };
  panel: { width: number; height: number; top: number; bottom: number } | null;
  topBarBottom: number;
  spaceAbove: number;
  spaceBelow: number;
  documentOverflowX: number;
  documentOverflowY: number;
  titleBottom: number;
  titleCount: number;
}

async function measure(session: Session): Promise<Geometry> {
  return session.page.evaluate(() => {
    const rect = (selector: string) => {
      const element = document.querySelector<HTMLElement>(selector);
      if (!element) return null;
      const box = element.getBoundingClientRect();
      return { width: box.width, height: box.height, top: box.top, bottom: box.bottom };
    };
    const card = rect(".menu__card");
    const row = rect(".carousel");
    const workspace = rect(".board-shell__workspace");
    const shell = rect(".board-shell");
    const rail = rect(".command-rail");
    const panel = rect("#details-panel");
    const topBar = rect(".site-head__inner");
    const titleRect = rect(".menu__title");
    return {
      shell: shell ?? { width: 0, height: 0, top: 0, bottom: 0 },
      card: card ?? { width: 0, height: 0, top: 0, bottom: 0 },
      row: row ?? { width: 0, height: 0, top: 0, bottom: 0 },
      workspace: workspace ?? { width: 0, height: 0, top: 0, bottom: 0 },
      rail: rail ?? { width: 0, height: 0, top: 0, bottom: 0 },
      panel,
      topBarBottom: topBar?.bottom ?? 0,
      spaceAbove: row && topBar ? row.top - topBar.bottom : 0,
      spaceBelow: row && rail ? rail.top - row.bottom : 0,
      documentOverflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      documentOverflowY: document.documentElement.scrollHeight - document.documentElement.clientHeight,
      titleBottom: titleRect?.bottom ?? 0,
      titleCount: document.querySelectorAll(".menu__title").length,
    };
  });
}

describe("board geometry viewport matrix", () => {
  it("positions the portrait Details card back over the selected card", async () => {
    // Arrange
    movieFixtures(1);
    const session = await openSession({ storage: savedSession(1) });
    await session.page.setViewportSize({ width: 390, height: 844 });
    await session.page.goto(sites().keyed);
    await settle(session.page);
    const card = session.page.locator(`[data-id="${imdbId(1)}"]`);
    const before = await card.boundingBox();

    // Act
    await card.press("Enter");
    await session.page.waitForSelector("#details-panel:not([hidden])");
    await session.page.waitForTimeout(320);
    const after = await session.page.locator("#details-panel").boundingBox();
    const state = await session.page.evaluate(() => ({
      cardInert: (document.querySelector(".menu__card--selected") as HTMLElement).inert,
      headerVisible: (document.querySelector(".details-panel__head") as HTMLElement)
        .getBoundingClientRect().height > 0,
      removeVisible: !(document.getElementById("details-remove") as HTMLElement).hidden,
    }));
    await session.close();

    // Assert
    expect(after).not.toBeNull();
    expect(after?.x).toBeCloseTo(before!.x, 0);
    expect(after?.y).toBeCloseTo(before!.y, 0);
    expect(after?.width).toBeCloseTo(before!.width, 0);
    expect(after?.height).toBeCloseTo(before!.height, 0);
    expect(state).toEqual({ cardInert: true, headerVisible: true, removeVisible: true });
  });

  for (const viewport of PORTRAIT_VIEWPORTS) {
    it(`renders a complete centered portrait feed and one-row bars at ${viewport.width}x${viewport.height}`, async () => {
      // Arrange
      movieFixtures(3);
      const session = await openSession({ storage: savedSession(3) });
      await session.page.setViewportSize(viewport);
      await session.page.goto(sites().keyed);
      await settle(session.page);

      // Act
      const geometry = await session.page.evaluate(() => {
        const rect = (element: Element | null) => {
          const box = element?.getBoundingClientRect();
          return box
            ? { top: box.top, right: box.right, bottom: box.bottom, left: box.left, width: box.width, height: box.height }
            : null;
        };
        const card = document.querySelector(".menu__card--selected");
        const poster = card?.querySelector(".menu__poster-wrap") ?? null;
        const column = document.querySelector(".carousel");
        const topBar = document.querySelector(".site-head__inner");
        const bottomBar = document.querySelector(".command-rail");
        const clear = document.getElementById("clear-all");
        const visible = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
          .filter((control) => getComputedStyle(control).display !== "none");
        const topControls = visible(".site-head button");
        const bottomControls = visible(".command-rail button");
        const controls = [...topControls, ...bottomControls];
        const remove = document.getElementById("rail-remove");
        const cardRect = rect(card);
        const posterRect = rect(poster);
        const topRect = rect(topBar);
        const bottomRect = rect(bottomBar);
        const columnRect = rect(column);
        const controlRects = controls.map(rect);
        return {
          layout: document.documentElement.dataset.layout,
          card: cardRect,
          poster: posterRect,
          column: columnRect,
          topBar: topRect,
          bottomBar: bottomRect,
          centerDelta: columnRect ? Math.abs(
            (columnRect.left + columnRect.right) / 2 - innerWidth / 2,
          ) : innerWidth,
          posterRatio: posterRect ? posterRect.width / posterRect.height : 0,
          fullyVisible: Boolean(
            cardRect && topRect && bottomRect
            && cardRect.top >= topRect.bottom
            && cardRect.bottom <= bottomRect.top,
          ),
          controlsMinSize: Math.min(
            ...controlRects.map((box) => Math.min(box?.width ?? 0, box?.height ?? 0)),
          ),
          barsOneRow: [topControls, bottomControls].every((barControls) => {
            const boxes = barControls.map(rect);
            const first = boxes[0];
            return Boolean(first && boxes.every((box) => box
              && Math.abs((box.top + box.bottom) - (first.top + first.bottom)) <= 2));
          }),
          clearIsFirst: Boolean(clear && topControls.every((control) => (
            rect(clear)?.left ?? innerWidth
          ) <= (rect(control)?.left ?? -1))),
          removeInBarsVisible: Boolean(remove && getComputedStyle(remove).display !== "none"),
          overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      await session.close();

      // Assert
      expect(geometry.layout).toBe("feed");
      expect(geometry.fullyVisible).toBe(true);
      expect(geometry.posterRatio).toBeCloseTo(2 / 3, 2);
      expect(geometry.column?.width).toBeLessThanOrEqual(520);
      expect(geometry.centerDelta).toBeLessThanOrEqual(1);
      expect(geometry.controlsMinSize).toBeGreaterThanOrEqual(48);
      expect(geometry.barsOneRow).toBe(true);
      expect(geometry.clearIsFirst).toBe(true);
      expect(geometry.removeInBarsVisible).toBe(false);
      expect(geometry.overflowX).toBeLessThanOrEqual(0);
    });
  }

  for (const viewport of [
    { width: 1280, height: 720 },
    { width: 1920, height: 1080 },
    { width: 2560, height: 1440 },
  ]) {
    it(`Popover fills the Watch body, Active option stays visible, and First and last regions are reachable by pointer; Pointer selects Zambia at ${viewport.width}x${viewport.height}`, async () => {
      // Arrange
      movieFixtures(1);
      world.regions.set("regions", { results: recordedRegions });
      world.providers.set("movie-1001", {
        CO: { flatrate: [], rent: [] },
        AR: { flatrate: [], rent: [] },
        ZM: { flatrate: [], rent: [] },
      });
      const session = await openSession({ storage: savedSession(1) });
      await session.page.setViewportSize(viewport);
      await session.page.goto(sites().keyed);
      await settle(session.page);
      await session.page.locator(`[data-id="${imdbId(1)}"]`).press("Enter");
      await session.page.waitForSelector("#details-panel:not([hidden])");
      await session.page.click("#country-control");

      // Act
      const opened = await session.page.evaluate(() => {
        const rect = (element: Element) => {
          const box = element.getBoundingClientRect();
          return { top: box.top, right: box.right, bottom: box.bottom, left: box.left };
        };
        const body = document.getElementById("details-watch-panel")!;
        const selector = document.getElementById("country-selector")!;
        const list = document.getElementById("country-list")!;
        const active = document.activeElement as HTMLElement;
        const listRect = list.getBoundingClientRect();
        const activeRect = active.getBoundingClientRect();
        const head = document.querySelector<HTMLElement>(".details-panel__head")!;
        return {
          body: rect(body),
          selector: rect(selector),
          headerVisible: head.getBoundingClientRect().bottom <= body.getBoundingClientRect().top &&
            head.getBoundingClientRect().height > 0,
          activeCode: active.dataset.code,
          centerDelta: Math.abs(
            (activeRect.top + activeRect.bottom) / 2 -
            (listRect.top + listRect.bottom) / 2,
          ),
        };
      });
      await session.page.locator("#country-list").hover();
      await session.page.mouse.wheel(0, -100_000);
      await session.page.waitForFunction(() =>
        (document.getElementById("country-list") as HTMLElement).scrollTop <= 1);
      await session.page.mouse.wheel(0, 100);
      await session.page.waitForFunction(() =>
        (document.getElementById("country-list") as HTMLElement).scrollTop >= 100);
      const argentinaViewport = await session.page.locator('[data-code="AR"]').evaluate((option) => {
        const list = document.getElementById("country-list")!.getBoundingClientRect();
        const box = option.getBoundingClientRect();
        return {
          visible: box.top >= list.top && box.bottom <= list.bottom,
          list: { top: list.top, bottom: list.bottom, height: list.height },
          option: { top: box.top, bottom: box.bottom, height: box.height },
        };
      });
      await session.page.locator('[data-code="AR"]').click();
      await session.page.waitForFunction(() =>
        document.getElementById("country-control")?.textContent === "Argentina (AR)");
      const argentina = await session.page.evaluate(() => ({
        control: document.getElementById("country-control")?.textContent,
        stored: localStorage.getItem("watchRegion.v1"),
      }));

      await session.page.click("#country-control");
      await session.page.locator("#country-list").hover();
      await session.page.mouse.wheel(0, 100_000);
      await session.page.waitForFunction(() => {
        const list = document.getElementById("country-list") as HTMLElement;
        return Math.abs(list.scrollHeight - list.clientHeight - list.scrollTop) <= 1;
      });
      const zambiaVisible = await session.page.locator('[data-code="ZM"]').evaluate((option) => {
        const list = document.getElementById("country-list")!.getBoundingClientRect();
        const box = option.getBoundingClientRect();
        return box.top >= list.top && box.bottom <= list.bottom;
      });
      await session.page.locator('[data-code="ZM"]').click();
      await session.page.waitForFunction(() =>
        document.getElementById("country-control")?.textContent === "Zambia (ZM)");
      const zambia = await session.page.evaluate(() => ({
        control: document.getElementById("country-control")?.textContent,
        stored: localStorage.getItem("watchRegion.v1"),
      }));

      await session.page.click("#country-control");
      const focusSamples = [];
      for (const key of ["ArrowDown", "ArrowDown", "a", "r"]) {
        await session.page.keyboard.press(key);
        focusSamples.push(await session.page.evaluate(() => {
          const active = document.activeElement as HTMLElement;
          const list = document.getElementById("country-list")!.getBoundingClientRect();
          const box = active.getBoundingClientRect();
          const style = getComputedStyle(active);
          return {
            code: active.dataset.code,
            topGap: box.top - list.top,
            rightGap: list.right - box.right,
            bottomGap: list.bottom - box.bottom,
            leftGap: box.left - list.left,
            outline: [
              style.outlineWidth,
              style.outlineWidth,
              style.outlineWidth,
              style.outlineWidth,
            ],
            outlineStyle: style.outlineStyle,
            outlineOffset: style.outlineOffset,
          };
        }));
      }
      await session.close();

      // Assert
      for (const side of ["top", "right", "bottom", "left"] as const) {
        expect(opened.selector[side]).toBeCloseTo(opened.body[side], 0);
      }
      expect(opened.headerVisible).toBe(true);
      expect(opened.activeCode).toBe("CO");
      expect(opened.centerDelta).toBeLessThanOrEqual(1);
      expect(argentinaViewport.visible, JSON.stringify(argentinaViewport)).toBe(true);
      expect(argentina).toEqual({ control: "Argentina (AR)", stored: "AR" });
      expect(zambiaVisible).toBe(true);
      expect(zambia).toEqual({ control: "Zambia (ZM)", stored: "ZM" });
      for (const sample of focusSamples) {
        expect(Math.min(sample.topGap, sample.rightGap, sample.bottomGap, sample.leftGap)).toBeGreaterThanOrEqual(0);
        expect(sample.outline).toEqual(["3px", "3px", "3px", "3px"]);
        expect(sample.outlineStyle).toBe("solid");
        expect(sample.outlineOffset).toBe("-5px");
      }
      expect(focusSamples.at(-1)?.code).toBe("AR");
    });
  }

  for (const panelWidth of [287, 520]) {
    it(`keeps the Details header fixed at ${panelWidth}px`, async () => {
      // Arrange
      movieFixtures(1);
      const session = await openSession({ storage: savedSession(1) });
      await session.page.setViewportSize({ width: 1280, height: 720 });
      await session.page.goto(sites().keyed);
      await settle(session.page);
      await session.page.locator(`[data-id="${imdbId(1)}"]`).press("Enter");
      await session.page.waitForSelector("#details-panel:not([hidden])");

      // Act
      const geometry = await session.page.evaluate((width) => {
        const panel = document.getElementById("details-panel")!;
        const workspace = document.getElementById("board-workspace")!;
        const title = document.getElementById("details-panel-title")!;
        const tabs = document.querySelector<HTMLElement>(".details-panel__tabs")!;
        const close = document.getElementById("details-close")!;
        const body = document.getElementById("details-watch-panel")!;
        panel.style.width = `${width}px`;
        workspace.style.gridTemplateColumns = `minmax(0, 1fr) ${width}px`;

        const measure = (text: string) => {
          title.textContent = text;
          const panelRect = panel.getBoundingClientRect();
          const titleRect = title.getBoundingClientRect();
          const tabsRect = tabs.getBoundingClientRect();
          const closeRect = close.getBoundingClientRect();
          const bodyRect = body.getBoundingClientRect();
          const titleStyle = getComputedStyle(title);
          return {
            panelWidth: panelRect.width,
            titleHeight: titleRect.height,
            lineHeight: Number.parseFloat(titleStyle.lineHeight),
            lineClamp: titleStyle.webkitLineClamp,
            textOverflow: titleStyle.textOverflow,
            tabsTop: tabsRect.top,
            closeTop: closeRect.top,
            closeRightGap: panelRect.right - closeRect.right,
            bodyTop: bodyRect.top,
          };
        };
        return {
          short: measure("Up"),
          long: measure("Harry Potter and the Philosopher's Stone (Extended)"),
        };
      }, panelWidth);
      await session.close();

      // Assert
      expect(geometry.short.panelWidth).toBeCloseTo(panelWidth, 0);
      expect(geometry.long.panelWidth).toBeCloseTo(panelWidth, 0);
      expect(Math.abs(geometry.short.tabsTop - geometry.short.closeTop)).toBeLessThanOrEqual(1);
      expect(geometry.short.closeRightGap).toBeLessThanOrEqual(20);
      expect(geometry.short.lineClamp).toBe("2");
      expect(geometry.short.titleHeight / geometry.short.lineHeight).toBeCloseTo(2, 1);
      expect(geometry.short.textOverflow).toBe("ellipsis");
      for (const key of ["tabsTop", "closeTop", "bodyTop"] as const) {
        expect(Math.abs(geometry.short[key] - geometry.long[key])).toBeLessThanOrEqual(1);
      }
    });

    it(`keeps the country control stable at ${panelWidth}px`, async () => {
      // Arrange
      movieFixtures(1);
      const session = await openSession({ storage: savedSession(1) });
      await session.page.setViewportSize({ width: 1280, height: 720 });
      await session.page.goto(sites().keyed);
      await settle(session.page);
      await session.page.locator(`[data-id="${imdbId(1)}"]`).press("Enter");
      await session.page.waitForSelector("#details-panel:not([hidden])");

      // Act
      const geometry = await session.page.evaluate((width) => {
        const panel = document.getElementById("details-panel")!;
        const workspace = document.getElementById("board-workspace")!;
        const control = document.getElementById("country-control")!;
        const row = control.closest<HTMLElement>(".watch-availability__country")!;
        panel.style.width = `${width}px`;
        workspace.style.gridTemplateColumns = `minmax(0, 1fr) ${width}px`;

        const measure = (name: string, code: string) => {
          const nameNode = control.querySelector<HTMLElement>(".watch-availability__country-name");
          const codeNode = control.querySelector<HTMLElement>(".watch-availability__country-code");
          if (nameNode && codeNode) {
            nameNode.textContent = name;
            codeNode.textContent = `(${code})`;
          }
          control.setAttribute("aria-label", `Country: ${name} (${code})`);
          const controlRect = control.getBoundingClientRect();
          const rowRect = row.getBoundingClientRect();
          const nameRect = nameNode?.getBoundingClientRect();
          const codeRect = codeNode?.getBoundingClientRect();
          const chevronRect = control.querySelector<SVGElement>(
            ".watch-availability__country-chevron",
          )?.getBoundingClientRect();
          return {
            width: controlRect.width,
            height: controlRect.height,
            rowWidth: rowRect.width,
            name: control.textContent?.replace(/\s+/g, " ").trim(),
            whiteSpace: getComputedStyle(control).whiteSpace,
            nameOverflow: nameRect ? nameRect.right > controlRect.right : true,
            codeVisible: Boolean(codeRect && codeRect.width > 0 && codeRect.right <= controlRect.right),
            chevronVisible: Boolean(chevronRect && chevronRect.width > 0 &&
              chevronRect.right <= controlRect.right),
            accessibleName: control.getAttribute("aria-label"),
            visibleLabel: Boolean(document.querySelector(".watch-availability__label")),
          };
        };
        return {
          short: measure("Cuba", "CU"),
          long: measure("Democratic Republic of the Congo (Kinshasa)", "CD"),
        };
      }, panelWidth);
      await session.close();

      // Assert
      expect(geometry.short.rowWidth).toBeCloseTo(geometry.short.width, 0);
      expect(geometry.long.rowWidth).toBeCloseTo(geometry.long.width, 0);
      expect(geometry.short.width).toBeCloseTo(geometry.long.width, 0);
      expect(geometry.short.height).toBeCloseTo(geometry.long.height, 0);
      expect(geometry.short.whiteSpace).toBe("nowrap");
      expect(geometry.long.whiteSpace).toBe("nowrap");
      expect(geometry.short.nameOverflow).toBe(false);
      expect(geometry.long.nameOverflow).toBe(false);
      expect(geometry.short.codeVisible).toBe(true);
      expect(geometry.long.codeVisible).toBe(true);
      expect(geometry.short.chevronVisible).toBe(true);
      expect(geometry.long.chevronVisible).toBe(true);
      expect(geometry.short.accessibleName).toBe("Country: Cuba (CU)");
      expect(geometry.long.accessibleName).toBe(
        "Country: Democratic Republic of the Congo (Kinshasa) (CD)",
      );
      expect(geometry.short.visibleLabel).toBe(false);
      expect(geometry.long.visibleLabel).toBe(false);
    });
  }

  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 1920, height: 1080 },
    { width: 2560, height: 1440 },
  ]) {
    it(`keeps long-title cards and metadata aligned at ${viewport.width}x${viewport.height}`, async () => {
      // Arrange
      const movies = [
        {
          id: imdbId(1),
          title: "Heat",
          year: 1995,
          rating: 8.7,
          posterUrl: "https://image.tmdb.org/t/p/w500/p.jpg",
          status: "ready",
          source: "tmdb",
          tmdbId: 949,
          mediaType: "movie",
        },
        {
          id: imdbId(2),
          title: "The Extraordinary Journey of a Movie Title That Continues Across More Than Four Visible Lines",
          year: null,
          rating: null,
          posterUrl: null,
          status: "ready",
          source: "imdb",
        },
      ];
      movieFixtures(2);
      const session = await openSession({
        storage: {
          "shortlistBoard.v1": JSON.stringify(movies),
          "movieVotes.v1": JSON.stringify({ budget: 4, byId: {} }),
        },
      });
      await session.page.setViewportSize(viewport);
      await session.page.goto(sites().keyed);
      await settle(session.page);

      // Act
      const geometry = await session.page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll<HTMLElement>(".menu__card"));
        const row = (card: HTMLElement) => card.querySelector<HTMLElement>(".menu__badges")!;
        const titleLines = (card: HTMLElement) => {
          const title = card.querySelector<HTMLElement>(".menu__title")!;
          return title.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(title).lineHeight);
        };
        const accent = document.createElement("span");
        accent.style.backgroundColor = "var(--accent)";
        document.body.append(accent);
        const accentColor = getComputedStyle(accent).backgroundColor;
        accent.remove();
        const goldSlots = cards.filter((card) => {
          const slot = card.querySelector<HTMLElement>(".menu__slot")!;
          return getComputedStyle(slot).backgroundColor === accentColor;
        });
        return {
          heights: cards.map((card) => card.getBoundingClientRect().height),
          badgeTops: cards.map((card) => row(card).getBoundingClientRect().top),
          rightOffsets: cards.map((card) =>
            card.querySelector<HTMLElement>(".menu__meta")!.getBoundingClientRect().right -
            row(card).getBoundingClientRect().right,
          ),
          titleLines: cards.map(titleLines),
          goldSlotCount: goldSlots.length,
        };
      });
      await session.close();

      // Assert
      expect(Math.abs(geometry.heights[0] - geometry.heights[1])).toBeLessThanOrEqual(1);
      expect(Math.abs(geometry.badgeTops[0] - geometry.badgeTops[1])).toBeLessThanOrEqual(1);
      expect(geometry.rightOffsets.every((offset) => Math.abs(offset) <= 1)).toBe(true);
      expect(geometry.titleLines.every((lines) => lines <= 2.01)).toBe(true);
      expect(geometry.goldSlotCount).toBe(1);
    });
  }

  for (const viewport of MATRIX) {
    it(`preserves card, rail, and panel geometry at ${viewport.width}x${viewport.height}`, async () => {
      // Arrange
      movieFixtures(9);
      const session = await openSession({ storage: savedSession(9) });
      await session.page.setViewportSize(viewport);
      await session.page.goto(sites().keyed);
      await settle(session.page);

      // Act
      const closed = await measure(session);
      await session.page.locator(`[data-id="${imdbId(1)}"]`).press("Enter");
      await session.page.waitForSelector("#details-panel:not([hidden])");
      const watch = await measure(session);
      await session.page.click("#details-tab-about");
      await session.page.evaluate(() => {
        const content = document.getElementById("details-about-content");
        if (content) {
          content.innerHTML = Array.from({ length: 30 }, (_, index) => `<p>Long overview paragraph ${index + 1}.</p>`).join("");
        }
      });
      const about = await measure(session);
      await session.close();

      // Assert
      expect(closed.documentOverflowX).toBeLessThanOrEqual(1);
      expect(closed.documentOverflowY).toBeLessThanOrEqual(1);
      expect(watch.documentOverflowX).toBeLessThanOrEqual(1);
      expect(watch.documentOverflowY).toBeLessThanOrEqual(1);
      expect(about.documentOverflowX).toBeLessThanOrEqual(1);
      expect(about.documentOverflowY).toBeLessThanOrEqual(1);

      for (const state of [watch, about]) {
        expect(Math.abs(state.card.width - closed.card.width)).toBeLessThanOrEqual(1);
        expect(Math.abs(state.card.height - closed.card.height)).toBeLessThanOrEqual(1);
        expect(Math.abs(state.row.height - closed.row.height)).toBeLessThanOrEqual(1);
        expect(Math.abs(state.rail.top - closed.rail.top)).toBeLessThanOrEqual(1);
        expect(state.panel?.height).toBeCloseTo(state.row.height, 0);
        expect(state.panel?.width).toBeCloseTo(state.card.width, 0);
        expect(
          Math.abs(state.spaceAbove - state.spaceBelow),
          JSON.stringify(state),
        ).toBeLessThanOrEqual(1);
        expect(state.titleBottom).toBeLessThan(state.rail.top);
      }
      expect(closed.titleCount).toBeGreaterThanOrEqual(3);
    });
  }

  it("loads the w780 TMDB variant at device scale factor 2", async () => {
    // Arrange
    movieFixtures(9);
    const session = await openSession({
      deviceScaleFactor: 2,
      storage: savedSession(9),
    });
    await session.page.setViewportSize({ width: 1920, height: 1080 });
    await session.page.goto(sites().keyed);
    await settle(session.page);
    await session.page.waitForFunction(() => {
      const image = document.querySelector<HTMLImageElement>(".menu__poster");
      return image?.complete === true && (image.currentSrc ?? "").length > 0;
    });

    // Act
    const poster = await session.page.evaluate(() => {
      const card = document.querySelector<HTMLElement>(".menu__card")!;
      const image = document.querySelector<HTMLImageElement>(".menu__poster")!;
      return {
        cardWidth: card.getBoundingClientRect().width,
        sizes: image.getAttribute("sizes"),
        srcset: image.getAttribute("srcset"),
        currentSrc: image.currentSrc,
      };
    });
    await session.close();

    // Assert
    expect(poster.cardWidth).toBeGreaterThan(0);
    expect(poster.sizes).toMatch(/^\d+px$/);
    expect(poster.srcset).toContain("/w500/");
    expect(poster.srcset).toContain("/w780/");
    expect(poster.currentSrc).toContain("/w780/");
  });
});
