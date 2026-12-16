import { describe, expect, it } from "vitest";
import { balkPlek, bereik, frequentie, hulplijnen, knoppen, naam, nieuweNoot, NIVEAUS } from "@/sb/muziek";

describe("noten lezen", () => {
  it("gebruikt Nederlandse namen", () => {
    expect(naam({ letter: 3, teken: 1 })).toBe("Fis");
    expect(naam({ letter: 2, teken: -1 })).toBe("Es");
    expect(naam({ letter: 5, teken: -1 })).toBe("As");
    expect(naam({ letter: 6, teken: -1 })).toBe("Bes");
    expect(naam({ letter: 6, teken: 0 })).toBe("B");
  });
  it("zet noten op de juiste plek", () => {
    expect(balkPlek({ letter: 2, octaaf: 4, sleutel: "g" })).toBe(0); // E4 onderste lijn
    expect(balkPlek({ letter: 3, octaaf: 5, sleutel: "g" })).toBe(8); // F5 bovenste lijn
    expect(balkPlek({ letter: 4, octaaf: 2, sleutel: "f" })).toBe(0); // G2 onderste lijn F-sleutel
    expect(balkPlek({ letter: 3, octaaf: 3, sleutel: "f" })).toBe(6); // F3 op de F-lijn
    expect(balkPlek({ letter: 0, octaaf: 4, sleutel: "g" })).toBe(-2); // centrale C: 1 hulplijn
  });
  it("tekent hulplijnen", () => {
    expect(hulplijnen(-2)).toEqual([-2]);
    expect(hulplijnen(-3)).toEqual([-2]);
    expect(hulplijnen(-4)).toEqual([-2, -4]);
    expect(hulplijnen(12)).toEqual([10, 12]);
    expect(hulplijnen(4)).toEqual([]);
  });
  it("blijft binnen het bereik en klopt per niveau", () => {
    for (const nv of NIVEAUS) for (const h of [0, 1, 2]) {
      const [lo, hi] = bereik(h);
      let vorige = null;
      for (let i = 0; i < 300; i++) {
        const n = nieuweNoot({ niveau: nv.id, hulplijnen: h, zeldzaam: false }, vorige);
        const p = balkPlek(n);
        expect(p).toBeGreaterThanOrEqual(lo);
        expect(p).toBeLessThanOrEqual(hi);
        expect(nv.sleutels).toContain(n.sleutel);
        if (!nv.tekens) expect(n.teken).toBe(0);
        expect(["Eis", "Bis", "Ces", "Fes"]).not.toContain(naam(n));
        if (vorige) expect(naam(n)).not.toBe(naam(vorige));
        const alle = knoppen({ niveau: nv.id, hulplijnen: h, zeldzaam: false }).rijen.flat().map((k) => k.naam);
        expect(alle).toContain(naam(n));
        vorige = n;
      }
    }
  });
  it("toont bij kruizen en mollen alle 21 knoppen", () => {
    const r = knoppen({ niveau: "pro", hulplijnen: 1, zeldzaam: false }).rijen.flat().map((k) => k.naam);
    expect(r).toHaveLength(21);
    expect(r).toEqual(expect.arrayContaining(["Eis", "Bis", "Ces", "Fes"]));
  });
  it("klinkt op de juiste hoogte", () => {
    expect(frequentie({ letter: 5, octaaf: 4, teken: 0 })).toBeCloseTo(440);
    expect(frequentie({ letter: 0, octaaf: 4, teken: 0 })).toBeCloseTo(261.63, 1);
  });
});
