import { describe, it, expect } from "vitest";
import { GAP, resizeLinked, smartRects } from "@/sb/geometry";
import type { Widget } from "@/sb/types";

const minimum = () => ({ w: 280, h: 200 });
const widget = (id: string, x: number, y: number, w: number, h: number): Widget => ({ id, type: "test", x, y, w, h, scale: 1, z: 1, locked: false, collapsed: false, data: {} });
describe("inhoud en gekoppelde randen", () => {
  it("Lesplanning en Vandaag staan op volle hoogte naast een 340 px geluidsmeter op een breed bord", () => {
    const [planning, vandaag, meter] = smartRects(["planning", "vandaag", "geluidsmeter"], 1359, 890);
    expect(planning).toMatchObject({ y: 16, h: 858 });
    expect(vandaag).toMatchObject({ y: 16, h: 858 });
    expect(meter).toMatchObject({ w: 340, h: 460, x: 1003 });
    expect(planning && vandaag && planning.x + planning.w + GAP).toBe(vandaag?.x);
    expect(vandaag && meter && vandaag.x + vandaag.w + GAP).toBe(meter?.x);
  });
  it("een gedeelde verticale lijn krimpt twee gestapelde buren tegelijk", () => {
    const rows = [widget("boven", 16, 16, 500, 300), widget("onder", 16, 332, 500, 300), widget("rechts", 532, 16, 300, 616)];
    const next = resizeLinked(rows, "rechts", "w", -100, 0, 1000, 800, minimum);
    expect(next.map(w => [w.x, w.w])).toEqual([[16, 400], [16, 400], [432, 400]]);
  });
  it("de minimummaat van de buur begrenst de hele gedeelde lijn", () => {
    const rows = [widget("links", 16, 16, 500, 600), widget("rechts", 532, 16, 300, 600)];
    const next = resizeLinked(rows, "rechts", "w", -400, 0, 1000, 800, minimum);
    expect(next.map(w => [w.x, w.w])).toEqual([[16, 280], [312, 520]]);
  });
  it("een horizontale deelrand maakt de onderste buur kleiner", () => {
    const rows = [widget("boven", 16, 16, 500, 300), widget("onder", 16, 332, 500, 300)];
    const next = resizeLinked(rows, "boven", "s", 0, 80, 1000, 800, minimum);
    expect(next.map(w => [w.y, w.h])).toEqual([[16, 380], [412, 220]]);
  });
  it("vastgezette buren verhinderen het verschuiven van hun gedeelde rand", () => {
    const rows = [widget("links", 16, 16, 500, 600), { ...widget("rechts", 532, 16, 300, 600), locked: true }];
    expect(resizeLinked(rows, "links", "e", 100, 0, 1000, 800, minimum)).toEqual(rows);
  });
  it("losse widgets zijn niet gekoppeld", () => {
    const rows = [widget("links", 16, 16, 400, 600), widget("rechts", 532, 16, 300, 600)];
    const next = resizeLinked(rows, "links", "e", 40, 0, 1000, 800, minimum);
    expect(next[0]?.w).toBe(440); expect(next[1]).toEqual(rows[1]);
  });
  it("een hoek beweegt beide deelranden zonder diagonale buren te vervormen", () => {
    const rows = [widget("a",16,16,400,300),widget("b",432,16,400,300),widget("c",16,332,400,300),widget("d",432,332,400,300)];
    const next = resizeLinked(rows,"a","se",40,50,1000,800,minimum);
    expect(next.map(w=>[w.x,w.y,w.w,w.h])).toEqual([[16,16,440,350],[472,16,360,350],[16,382,440,250],[472,382,360,250]]);
  });
});