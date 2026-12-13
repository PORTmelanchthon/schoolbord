import { describe, expect, it } from "vitest";
import { afstandKm, afstandTekst, punten, trekRondes, oordeel } from "@/sb/raadspel";

describe("raadspel", () => {
  it("rekent afstanden over de aarde", () => {
    expect(afstandKm([51.92, 4.48], [51.92, 4.48])).toBe(0);
    // Rotterdam - Amsterdam ongeveer 57 km
    expect(afstandKm([51.92, 4.48], [52.37, 4.9])).toBeGreaterThan(50);
    expect(afstandKm([51.92, 4.48], [52.37, 4.9])).toBeLessThan(65);
    // tegenoverliggende punten = halve omtrek
    expect(Math.round(afstandKm([0, 0], [0, 180]))).toBe(20015);
    // over de datumgrens is kort
    expect(afstandKm([0, 179.5], [0, -179.5])).toBeLessThan(120);
  });
  it("geeft punten die met de afstand dalen", () => {
    expect(punten(0)).toBe(1000);
    expect(punten(25)).toBe(1000);
    expect(punten(500)).toBeGreaterThan(punten(2000));
    expect(punten(20000)).toBeLessThan(5);
    expect(punten(Number.NaN)).toBe(0);
  });
  it("schrijft afstanden leesbaar", () => {
    expect(afstandTekst(0.4)).toBe("400 m");
    expect(afstandTekst(3.25)).toBe("3,3 km");
    expect(afstandTekst(1240)).toMatch(/^1.240 km$/);
  });
  it("trekt rondes zonder dubbele foto's", () => {
    const r = trekRondes(["a", "b", "c", "d"], 3);
    expect(r).toHaveLength(3);
    expect(new Set(r).size).toBe(3);
    expect(trekRondes(["a", "b"], 10)).toHaveLength(2);
  });
  it("geeft een kort oordeel", () => {
    expect(oordeel(10)).toBe("Raak!");
    expect(oordeel(8000)).toBe("Ver weg");
  });
});

describe("raadspel richting", () => {
  it("geeft de kompasrichting", async () => {
    const { richting } = await import("@/sb/raadspel");
    expect(Math.round(richting([0, 0], [1, 0]))).toBe(0); // noord
    expect(Math.round(richting([0, 0], [0, 1]))).toBe(90); // oost
    expect(Math.round(richting([0, 0], [-1, 0]))).toBe(180); // zuid
    expect(Math.round(richting([0, 0], [0, -1]))).toBe(270); // west
  });
});

describe("raadspel spreiding", () => {
  it("kiest liefst een land dat nog niet langskwam", async () => {
    const { zoekPlek } = await import("@/sb/raadspel");
    const plekken: [string, string, number, number][] = [
      ["Dam", "Nederland", 52, 4],
      ["Markthal", "Nederland", 51, 4],
      ["Big Ben", "VK", 51, 0],
      ["Atomium", "België", 50, 4],
      ["Colosseum", "Italië", 41, 12],
      ["Eiffeltoren", "Frankrijk", 48, 2],
    ];
    const fetchFn = (async () =>
      new Response(
        JSON.stringify({
          data: [
            {
              id: "1",
              is_pano: true,
              thumb_2048_url: "x",
              computed_geometry: { coordinates: [4, 52] },
            },
          ],
        }),
      )) as typeof fetch;
    for (let i = 0; i < 20; i++) {
      const p = await zoekPlek(plekken, "t", {
        fetchFn,
        vermijd: ["Dam", "Nederland"],
        tegelijk: 2,
      });
      expect(p.land).not.toBe("Nederland");
    }
  });
});
