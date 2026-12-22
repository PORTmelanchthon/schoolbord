import { describe, expect, it } from "vitest";
import { arrange, intersects, mogelijkeIndelingen, rectOf, volgendeDraai } from "@/sb/geometry";
import { validateTab } from "@/sb/store";
import type { Widget } from "@/sb/types";

const maak = (types: string[]): Widget[] => types.map((type, i) => ({ id: `${type}${i}`, type, x: 0, y: 0, w: 300, h: 220, scale: 1, z: 1, locked: false, collapsed: false, data: {} }));
const namen = (types: string[], w = 1900, h = 940) => mogelijkeIndelingen(maak(types), w, h).map((o) => o.naam);

describe("Kiezen uit indelingen", () => {
  it("biedt alleen indelingen aan die echt verschillen", () => {
    expect(namen(["timer"])).toEqual(["Automatisch"]);
    expect(namen(["timer", "score"])).toEqual(["Automatisch", "Onder elkaar", "Groot links", "Groot boven"]);
    expect(namen(["vandaag", "timer", "score"]).length).toBeGreaterThanOrEqual(6);
  });
  for (const [w, h] of [[1900, 940], [1280, 500], [820, 1040], [1180, 680]] as const)
    it(`past elke indeling zonder overlap op ${w}x${h}`, () => {
      for (let n = 1; n <= 6; n++) for (const o of mogelijkeIndelingen(maak(["vandaag", "timer", "score", "stoplicht", "klok", "notities"].slice(0, n)), w, h)) {
        o.widgets.forEach((a, i) => {
          expect(a.x).toBeGreaterThanOrEqual(10); expect(a.x + a.w).toBeLessThanOrEqual(w - 9); expect(a.y + a.h).toBeLessThanOrEqual(h - 9);
          o.widgets.slice(i + 1).forEach((c) => expect(intersects(rectOf(a), rectOf(c), 9)).toBe(false));
        });
      }
    });
  it("geeft een inhoudswidget het grote vak en wisselt daarna door", () => {
    const ws = maak(["timer", "vandaag", "score"]), grootste = (d: number) => arrange(ws, 1900, 940, false, 5, d).reduce((a, b) => (a.w * a.h > b.w * b.h ? a : b)).type;
    expect([grootste(0), grootste(1), grootste(2)]).toEqual(["vandaag", "score", "timer"]);
    expect(volgendeDraai(ws, 1900, 940, 5, 2)).toBe(0);
    expect(volgendeDraai(maak(["timer"]), 1900, 940, 0, 0)).toBeNull();
  });
  it("laat een vergrendeld widget staan", () => {
    const ws = maak(["timer", "score", "vandaag"]); ws[0] = { ...ws[0]!, locked: true, x: 10, y: 10 };
    for (const o of mogelijkeIndelingen(ws, 1900, 940)) expect(o.widgets[0]).toEqual(ws[0]);
  });
  it("gebruikt de ruimte aan beide kanten van een vergrendeld widget en geeft keuze", () => {
    const ws = maak(["timer", "score", "stoplicht", "klok"]); ws[0] = { ...ws[0]!, locked: true, x: 560, y: 150, w: 400, h: 300 };
    const opties = mogelijkeIndelingen(ws, 1536, 606);
    expect(opties.length).toBeGreaterThan(1);
    const vrij = opties[0]!.widgets.slice(1);
    expect(vrij.some((w) => w.x < 560) && vrij.some((w) => w.x > 900)).toBe(true);
    for (const o of opties) o.widgets.forEach((a, i) => o.widgets.slice(i + 1).forEach((c) => expect(intersects(rectOf(a), rectOf(c), 0)).toBe(false)));
  });
  it("laat geen widget onder het bord uitsteken op FHD 150% met 6 widgets", () => {
    for (const o of mogelijkeIndelingen(maak(["vandaag", "timer", "score", "stoplicht", "klok", "regels"]), 1280, 496)) for (const w of o.widgets) expect(w.y + w.h).toBeLessThanOrEqual(496);
  });
  it("maakt vakken niet lager dan Automatisch of 280 px", () => {
    for (const h of [500, 606, 940]) for (let n = 2; n <= 6; n++) {
      const opties = mogelijkeIndelingen(maak(Array(n).fill("timer")), 1280, h), laagste = (ws: Widget[]) => Math.min(...ws.map((w) => w.h));
      for (const o of opties) expect(laagste(o.widgets)).toBeGreaterThanOrEqual(Math.min(280, laagste(opties[0]!.widgets)) - 1);
    }
  });
  it("bewaart de keuze en vangt onzin op", () => {
    const tab = { id: "a", naam: "2B", strokes: [], widgets: [] };
    expect(validateTab({ ...tab, arrangeVariant: 6, arrangeDraai: 2 })).toMatchObject({ arrangeVariant: 6, arrangeDraai: 2 });
    expect(validateTab({ ...tab, arrangeVariant: 99, arrangeDraai: -1 })).toMatchObject({ arrangeVariant: 0, arrangeDraai: undefined });
  });
});
