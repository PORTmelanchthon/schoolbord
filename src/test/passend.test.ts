import { describe, expect, it } from "vitest";
import { besteKolommen, leesbareBladen } from "@/sb/passend";

describe("besteKolommen", () => {
  it("zet vakken naast elkaar in een breed vlak en onder elkaar in een smal vlak", () => {
    expect(besteKolommen(3, 4, 1)).toBe(3);
    expect(besteKolommen(3, 0.4, 1)).toBe(1);
    expect(besteKolommen(4, 1, 1)).toBe(2);
  });
  it("houdt rekening met de vorm van een vak", () => {
    expect(besteKolommen(3, 1, 2.6)).toBe(1);
    expect(besteKolommen(1, 5, 1)).toBe(1);
  });
});

describe("leesbareBladen", () => {
  it("toont alles op één blad als dat leesbaar kan", () => {
    expect(leesbareBladen(7, { w: 1200, h: 500 }, 9, 7).per).toBe(7);
  });
  it("maakt liever meer bladen dan letters onder de 16 px", () => {
    const r = leesbareBladen(7, { w: 480, h: 125 }, 9, 7);
    expect(r.per).toBeLessThan(7);
    expect(r.letter).toBeGreaterThanOrEqual(16);
  });
});
