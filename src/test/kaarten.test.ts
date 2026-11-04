import { describe, expect, it } from "vitest";
import { GEBIEDEN, inBox, landNaam, volgendeVraag } from "@/sb/kaarten";

describe("kaarten", () => {
  it("heeft alle acht gebieden", () => {
    expect(GEBIEDEN.map((g) => g.naam)).toEqual(["Wereld", "Europa", "Azië", "Afrika", "Noord-Amerika", "Zuid-Amerika", "Oceanië", "Nederland"]);
  });
  it("landnamen in het Nederlands", () => {
    expect(landNaam("DE", "Germany")).toBe("Duitsland");
    expect(landNaam("GB", "United Kingdom")).toBe("Verenigd Koninkrijk");
  });
  it("Peru ligt in Zuid-Amerika, niet in Europa", () => {
    const zam = GEBIEDEN.find((g) => g.id === "zuid-amerika")!.box;
    const eu = GEBIEDEN.find((g) => g.id === "europa")!.box;
    expect(inBox([-75, -9], zam)).toBe(true);
    expect(inBox([-75, -9], eu)).toBe(false);
  });
  it("quiz vraagt nooit twee keer hetzelfde land achter elkaar", () => {
    for (let i = 0; i < 20; i++) expect(volgendeVraag(["a", "b", "c"], "a")).not.toBe("a");
  });
});
