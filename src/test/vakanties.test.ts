import { describe, expect, it } from "vitest";
import { dagenTot, dag, schooldagenTot, volgendeVakantie } from "@/sb/vakanties";

describe("vakanties regio Midden", () => {
  it("vindt de kerstvakantie vanaf 12 december 2026", () => {
    const v = volgendeVakantie(new Date(2026, 11, 12, 21, 0));
    expect(v?.naam).toBe("Kerstvakantie");
    expect(v?.van).toBe("2026-12-19");
    expect(v?.bezig).toBe(false);
  });
  it("tijdens de vakantie is hij bezig", () => {
    expect(volgendeVakantie(new Date(2026, 11, 28))?.bezig).toBe(true);
  });
  it("telt kalenderdagen en schooldagen", () => {
    const nu = new Date(2026, 11, 12); // zaterdag
    expect(dagenTot(nu, dag("2026-12-19"))).toBe(7);
    expect(schooldagenTot(nu, dag("2026-12-19"))).toBe(5);
  });
});
