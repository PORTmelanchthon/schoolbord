import { describe, expect, it } from "vitest";
import { arrange, intersects, rectOf, findFreeSpot, HEADER_H, DOCK_RESERVE } from "@/sb/geometry";
import { evaluate } from "@/sb/calc";
import { makeGroups } from "@/sb/widgets/groups";
import { validateState, validateTab, nextTabName, defaultState } from "@/sb/store";
import type { Widget } from "@/sb/types";

const w = (id: string, x: number, y: number, locked = false): Widget => ({ id, type: "timer", x, y, w: 300, h: 220, scale: 1, z: 1, locked, collapsed: false, data: {} });

describe("Rangschikken", () => {
  it("geeft het gecombineerde stoplicht dezelfde helft als lesplanning", () => {
    const out = arrange([{ ...w("signal", 0, 0), type: "stoplicht" }, w("plan", 0, 0)], 1366, 616, false);
    expect(out[0]).toMatchObject({ x: 16, y: 16, w: 659, h: 584 });
    expect(out[1]).toMatchObject({ x: 691, y: 16, w: 659, h: 584 });
  });
  it("vergrendelde widgets blijven staan en niets overlapt", () => {
    const ws = [w("a", 0, 0), w("b", 0, 0), w("c", 0, 0), w("lock", 500, 200, true)];
    const out = arrange(ws, 1280, 700, false);
    expect(out.find((x) => x.id === "lock")).toMatchObject({ x: 500, y: 200 });
    for (let i = 0; i < out.length; i++)
      for (let j = i + 1; j < out.length; j++) expect(intersects(rectOf(out[i]!), rectOf(out[j]!))).toBe(false);
  });
  for (const [width, height] of [[1366, 768], [1920, 1080]] as const) {
    it(`vult ${width}×${height} zonder overlap, met 16 px tussenruimte en tot 6 widgets binnen één bord`, () => {
      const bh = height - HEADER_H - DOCK_RESERVE;
      for (const count of [1, 2, 3, 4, 6, 7, 12, 19, 30]) {
        const out = arrange(Array.from({ length: count }, (_, i) => w(String(i), 0, 0)), width, bh, false);
        expect(Math.min(...out.map((item) => item.x))).toBe(16);
        expect(Math.min(...out.map((item) => item.y))).toBe(16);
        expect(Math.max(...out.map((item) => item.x + item.w))).toBeGreaterThanOrEqual(width - 17);
        expect(Math.max(...out.map((item) => item.y + item.h))).toBeGreaterThanOrEqual(bh - 17);
        for (const [i, item] of out.entries()) {
          expect(item.x + item.w).toBeLessThanOrEqual(width - 16);
          expect(item.h).toBeGreaterThanOrEqual(200);
          if (count <= 6) expect(item.y + item.h).toBeLessThanOrEqual(bh);
          for (const other of out.slice(i + 1)) expect(intersects(rectOf(item), rectOf(other), 15.9)).toBe(false);
        }
      }
    });
  }
  it("1 widget vult het bord, 2 widgets staan naast elkaar", () => {
    const [one] = arrange([w("a", 0, 0)], 1280, 700, false);
    expect(one).toMatchObject({ x: 16, y: 16, w: 1248, h: 668, scale: 1 });
    const two = arrange([w("a", 0, 0), w("b", 0, 0)], 1280, 700, false);
    expect(two[0]!.w).toBe(616);
    expect(two[1]!.x).toBe(648);
    expect(two[1]!.h).toBe(668);
  });
});

describe("Nieuwe widget plaatsen", () => {
  it("kiest de eerste vrije plek met 16 px tussenruimte", () => {
    expect(findFreeSpot([], 300, 220, 1366, 616)).toEqual({ x: 16, y: 16 });
    expect(findFreeSpot([w("first", 16, 16)], 300, 220, 1366, 616)).toEqual({ x: 332, y: 16 });
  });
  it("verschuift 40 px wanneer er geen vrije plek is", () => {
    expect(findFreeSpot([{ ...w("full", 16, 16), w: 900, h: 550 }], 600, 400, 1000, 600)).toEqual({ x: 56, y: 56 });
  });
  it("houdt de verschoven widget volledig binnen beeld", () => {
    expect(findFreeSpot([{ ...w("obstacle", 0, 0), w: 1000, h: 600 }, w("last", 700, 300)], 600, 400, 1000, 600)).toEqual({ x: 400, y: 200 });
  });
});

describe("Calculator", () => {
  it("rekent zonder eval", () => {
    expect(evaluate("2+3×4")).toBe(14);
    expect(evaluate("√(16)+2^3")).toBe(12);
    expect(evaluate("sin(90)", true)).toBe(1);
    expect(evaluate("50%")).toBe(0.5);
    expect(() => evaluate("alert(1)")).toThrow();
  });
});

describe("Opslag en import", () => {
  it("valt terug bij kapotte data en weigert vreemde bestanden", () => {
    expect(validateState({ foo: 1 })).toBeNull();
    expect(validateState({ version: 2, tabs: [] })).toBeNull();
    expect(validateTab({ widgets: "x" })).toBeNull();
    expect(validateState(defaultState())?.tabs).toHaveLength(1);
  });
  it("nieuwe tabbladen heten Klas N", () => {
    expect(nextTabName([{ id: "1", naam: "Klas 1", widgets: [], strokes: [] }])).toBe("Klas 2");
  });
  it("behoudt Vandaag-inhoud per klas na serialiseren en laden", () => {
    const state = defaultState();
    const first = state.tabs[0];
    if (!first) throw new Error("Klas ontbreekt");
    first.widgets = [{ ...w("today", 16, 16), type: "vandaag", data: { lesdoel: "Breuken optellen", programma: "Uitleg\nOefenen", huiswerk: "Opdracht 12" } }];
    state.tabs.push({ id: "second", naam: "Klas 2", widgets: [], strokes: [] });
    const loaded = validateState(JSON.parse(JSON.stringify(state)));
    expect(loaded?.tabs[0]?.widgets[0]?.data).toEqual({ lesdoel: "Breuken optellen", programma: "Uitleg\nOefenen", huiswerk: "Opdracht 12" });
    expect(loaded?.tabs[1]?.widgets).toEqual([]);
  });
});

describe("Groepjesmaker", () => {
  const names = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
  it("groepjes van 4 bij 10 namen geeft 3 groepen, iedereen één keer", () => {
    const g = makeGroups(names, "grootte", 4);
    expect(g).toHaveLength(3);
    expect(g.flat().sort()).toEqual(names);
  });
  it("aantal groepen 2 geeft 2 groepen van 5", () => {
    expect(makeGroups(names, "aantal", 2).map((x) => x.length)).toEqual([5, 5]);
  });
});
