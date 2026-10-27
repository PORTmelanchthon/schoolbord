import { describe, it, expect } from "vitest";
import { galgjeStatus, normaliseerWoord, MAX_FOUTEN } from "@/sb/widgets/galgje";
import { nieuwsEmbed } from "@/sb/widgets/nieuws";
describe("galgje", () => {
  it("normaliseert accenten en hoofdletters", () => expect(normaliseerWoord("pinguïn")).toBe("PINGUIN"));
  it("wint als alle letters geraden zijn", () => expect(galgjeStatus("OMA", ["O", "M", "A"]).gewonnen).toBe(true));
  it("verliest na 8 fouten", () => {
    expect(MAX_FOUTEN).toBe(8);
    expect(galgjeStatus("OMA", "BCDEFGHI".split("")).verloren).toBe(true);
    expect(galgjeStatus("OMA", "BCDEFGH".split("")).verloren).toBe(false);
  });
});
describe("nieuws", () => {
  it("herkent YouTube-links", () => expect(nieuwsEmbed("https://youtu.be/dQw4w9WgXcQ")).toContain("embed/dQw4w9WgXcQ"));
  it("weigert onbekende links", () => expect(nieuwsEmbed("https://example.com")).toBeNull());
});
