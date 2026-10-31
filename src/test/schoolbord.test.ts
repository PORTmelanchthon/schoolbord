import { describe, expect, it } from "vitest";
import { arrange, intersects, rectOf } from "@/sb/geometry";
import { evaluate } from "@/sb/calc";
import { makeGroups } from "@/sb/widgets/groups";
import { validateState, validateTab, nextTabName, defaultState } from "@/sb/store";
import type { Widget } from "@/sb/types";

const w = (id: string, x: number, y: number, locked = false): Widget => ({ id, type: "timer", x, y, w: 300, h: 220, scale: 1, z: 1, locked, collapsed: false, data: {} });

describe("Rangschikken", () => {
  it("houdt het stoplicht als verticale zuil naast andere widgets", () => {
    const out = arrange([{ ...w("signal", 0, 0), type: "stoplicht" }, w("plan", 0, 0), w("score", 0, 0)], 1280, 700, false);
    const signal = out[0];
    if (!signal) throw new Error("Stoplicht ontbreekt");
    expect(signal.h).toBe(668);
    expect(signal.w).toBeLessThan(signal.h);
    for (const item of out.slice(1)) { expect(item.x).toBeGreaterThan(signal.x + signal.w); expect(intersects(rectOf(signal), rectOf(item))).toBe(false); }
  });
  it("vergrendelde widgets blijven staan en niets overlapt", () => {
    const ws = [w("a", 0, 0), w("b", 0, 0), w("c", 0, 0), w("lock", 500, 200, true)];
    const out = arrange(ws, 1280, 700, false);
    expect(out.find((x) => x.id === "lock")).toMatchObject({ x: 500, y: 200 });
    for (let i = 0; i < out.length; i++)
      for (let j = i + 1; j < out.length; j++) expect(intersects(rectOf(out[i]!), rectOf(out[j]!))).toBe(false);
  });
  it("schaalt niet kleiner dan 60%", () => {
    const ws = Array.from({ length: 30 }, (_, i) => w(String(i), 0, 0));
    const out = arrange(ws, 800, 500, false);
    expect(Math.min(...out.map((x) => x.scale))).toBeCloseTo(0.6);
  });
  it("1 widget vult het bord, 2 widgets staan naast elkaar", () => {
    const [one] = arrange([w("a", 0, 0)], 1280, 700, false);
    expect(one).toMatchObject({ x: 16, y: 16, w: 1248, h: 668, scale: 1 });
    const two = arrange([w("a", 0, 0), w("b", 0, 0)], 1280, 700, false);
    expect(two[0]!.w).toBe(616);
    expect(two[1]!.x).toBe(648);
    expect(two[1]!.h).toBe(668);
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
