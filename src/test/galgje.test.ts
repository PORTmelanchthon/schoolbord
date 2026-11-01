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

import { REGISTRY, WIDGET_LIST } from "@/sb/registry";
import { kanaalEmbed } from "@/sb/widgets/nieuws";
describe("samengevoegde widgets", () => {
  it("oude losse widgets staan niet meer in het menu maar werken nog", () => {
    const menu = WIDGET_LIST.filter((d) => !d.verborgen).map((d) => d.type);
    for (const t of ["media", "groepjes", "werkhouding"]) { expect(menu).not.toContain(t); expect(REGISTRY[t]).toBeDefined(); }
    expect(menu).toContain("schoolregels");
  });
  it("Jeugdjournaal speelt alleen lange uitzendingen (geen Shorts)", () =>
    expect(kanaalEmbed("UC-bbHiTZGWKbsCjpzUfrk6Q")).toContain("list=UULF-bbHiTZGWKbsCjpzUfrk6Q"));
  it("Spotify-links worden ook herkend", () => expect(nieuwsEmbed("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M")).toContain("open.spotify.com/embed"));
});
