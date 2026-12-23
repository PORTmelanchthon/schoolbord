import { beforeEach, describe, expect, it } from "vitest";
import { CATEGORIEEN, WIDGET_LIST } from "../sb/registry";
import { heeftPlaatje } from "../sb/components/menuPlaatjes";
import { leesGebruik, menuRaster, telGebruik, vaakGebruikt, zoekWidgets, VAAK_MAX } from "../sb/widgetmenu";

const menu = WIDGET_LIST.filter((d) => !d.verborgen);

describe("widgetmenu", () => {
  beforeEach(() => localStorage.clear());
  it("elk widget heeft een soort en een tekening", () => {
    for (const d of menu) {
      expect(CATEGORIEEN.some((c) => c.id === d.categorie), d.type).toBe(true);
      expect(heeftPlaatje(d.type), d.type).toBe(true);
    }
  });
  it("vaak gebruikt: eigen gebruik eerst, aangevuld tot het maximum", () => {
    expect(vaakGebruikt(menu, {})).toHaveLength(VAAK_MAX);
    telGebruik("muziek"); telGebruik("qr"); telGebruik("qr");
    const v = vaakGebruikt(menu, leesGebruik()).map((d) => d.type);
    expect(v.slice(0, 3)).toEqual(["qr", "muziek", "timer"]);
    expect(new Set(v).size).toBe(VAAK_MAX);
  });
  it("kapotte opslag telt als leeg", () => {
    localStorage.setItem("schoolbord:gebruik", '{"qr":"veel"');
    expect(leesGebruik()).toEqual({});
  });
  it("zoekt op naam, onderdeel en zonder accenten", () => {
    const z = (q: string) => zoekWidgets(menu, q).map((d) => d.type);
    expect(z("stopwatch")).toEqual(["timer"]);
    expect(z("groepjes")).toContain("namen");
    expect(z("KLO")[0]).toBe("klok");
    expect(z("stilte")).toContain("stoplicht");
    expect(z("nos")).toEqual(["nieuws"]);
    expect(z("wekker")).toEqual(["timer"]);
    expect(z("loting")).toEqual(["namen"]);
    expect(z("bestaatniet")).toEqual([]);
  });
  it("alles past altijd in het raster", () => {
    for (let n = 1; n <= 60; n++) for (const smal of [true, false]) { const r = menuRaster(n, 4, smal); expect(r.kolommen * r.rijen).toBeGreaterThanOrEqual(n); }
  });
});
