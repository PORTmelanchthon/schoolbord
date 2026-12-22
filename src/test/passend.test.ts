import { describe, expect, it } from "vitest";
import { besteKolommen } from "@/sb/passend";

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
