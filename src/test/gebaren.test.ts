import { describe, expect, it } from "vitest";
import { gebaar, naarViewBox } from "@/sb/gebaren";

const r = { left: 100, top: 50, width: 800, height: 600 };

describe("naarViewBox", () => {
  it("meet: kaart in het midden met witte randen", () => {
    // viewBox 1000x600 in 800x600 -> schaal 0.8, verticaal 60px rand
    const [x, y] = naarViewBox(500, 350, r, 1000, 600, "meet");
    expect(x).toBeCloseTo(500);
    expect(y).toBeCloseTo(300);
    const [x0, y0] = naarViewBox(100, 110, r, 1000, 600, "meet");
    expect(x0).toBeCloseTo(0);
    expect(y0).toBeCloseTo(0);
  });
  it("slice: kaart vult het vak en valt er deels buiten", () => {
    // viewBox 1600x850 in 800x600 -> schaal 600/850
    const s = 600 / 850;
    const [x, y] = naarViewBox(100, 50, r, 1600, 850, "slice");
    expect(x).toBeCloseTo((1600 * s - 800) / 2 / s);
    expect(y).toBeCloseTo(0);
  });
});

describe("gebaar", () => {
  const v = { k: 2, x: -100, y: -50 };
  it("één vinger schuift precies mee", () => {
    expect(gebaar(v, [[10, 10]], [[40, 30]], 1, 8)).toEqual({ k: 2, x: -70, y: -30 });
  });
  it("knijpen houdt het punt onder de vingers vast", () => {
    const oud: [number, number][] = [[100, 100], [200, 100]];
    const nieuw: [number, number][] = [[50, 100], [250, 100]];
    const n = gebaar(v, oud, nieuw, 1, 8);
    expect(n.k).toBeCloseTo(4);
    // kaartpunt onder het midden (150,100) blijft onder het midden
    const kaart = [(150 - v.x) / v.k, (100 - v.y) / v.k];
    expect(kaart[0]! * n.k + n.x).toBeCloseTo(150);
    expect(kaart[1]! * n.k + n.y).toBeCloseTo(100);
  });
  it("twee vingers samen schuiven de kaart", () => {
    const n = gebaar(v, [[100, 100], [200, 100]], [[130, 120], [230, 120]], 1, 8);
    expect(n).toEqual({ k: 2, x: -70, y: -30 });
  });
  it("zoom blijft binnen grenzen", () => {
    expect(gebaar(v, [[0, 0], [10, 0]], [[0, 0], [1000, 0]], 1, 8).k).toBe(8);
    expect(gebaar(v, [[0, 0], [1000, 0]], [[0, 0], [1, 0]], 1, 8).k).toBe(1);
  });
});
