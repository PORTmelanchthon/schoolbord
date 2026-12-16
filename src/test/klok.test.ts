import { describe, expect, it } from "vitest";
import { datumTekst, tijdInWoorden, wijzerHoeken } from "@/sb/klok";

describe("tijdInWoorden", () => {
  it("zegt hele, halve en kwartieren zoals in het Nederlands", () => {
    expect(tijdInWoorden(15, 0)).toBe("drie uur");
    expect(tijdInWoorden(3, 15)).toBe("kwart over drie");
    expect(tijdInWoorden(3, 30)).toBe("half vier");
    expect(tijdInWoorden(3, 45)).toBe("kwart voor vier");
    expect(tijdInWoorden(0, 0)).toBe("twaalf uur");
    expect(tijdInWoorden(12, 30)).toBe("half één");
  });
  it("rekent rond het halve uur vanaf half", () => {
    expect(tijdInWoorden(3, 10)).toBe("tien over drie");
    expect(tijdInWoorden(3, 20)).toBe("tien voor half vier");
    expect(tijdInWoorden(3, 25)).toBe("vijf voor half vier");
    expect(tijdInWoorden(3, 35)).toBe("vijf over half vier");
    expect(tijdInWoorden(3, 40)).toBe("tien over half vier");
    expect(tijdInWoorden(3, 50)).toBe("tien voor vier");
  });
  it("rondt af op hele 5 minuten", () => {
    expect(tijdInWoorden(3, 44)).toBe("kwart voor vier");
    expect(tijdInWoorden(3, 42)).toBe("tien over half vier");
    expect(tijdInWoorden(3, 7)).toBe("vijf over drie");
    expect(tijdInWoorden(6, 31)).toBe("half zeven");
    expect(tijdInWoorden(6, 33)).toBe("vijf over half zeven");
    expect(tijdInWoorden(11, 58)).toBe("twaalf uur");
    expect(tijdInWoorden(12, 26)).toBe("vijf voor half één");
  });
});

describe("klok", () => {
  it("geeft de datum in het Nederlands", () => {
    expect(datumTekst(new Date(2026, 11, 16))).toBe("woensdag 16 december");
  });
  it("zet de wijzers goed", () => {
    expect(wijzerHoeken(new Date(2026, 0, 1, 3, 30, 0))).toEqual({ uur: 105, minuut: 180, seconde: 0 });
  });
});
