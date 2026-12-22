import { beforeEach, describe, expect, it } from "vitest";
import { defaultState, newTab, useBoard, validateTab } from "@/sb/store";
import { voegSamen } from "@/sb/samenvoegen";
import { schaalLijn } from "@/sb/components/DrawLayer";
import type { BoardState, Tab } from "@/sb/types";

const actief = () => { const s = useBoard.getState(); return s.tabs.find((t) => t.id === s.activeTabId)!; };

describe("Twee tabbladen samenvoegen", () => {
  const settings = defaultState().settings;
  const a = newTab("A"), b = newTab("B");
  const basis = { tabs: new Map([[a.id, a], [b.id, b]]), settings };
  const extern = (tabs: Tab[]): BoardState => ({ version: 1, activeTabId: tabs[0]!.id, settings, tabs });

  it("houdt eigen wijzigingen en neemt die van het andere tabblad over", () => {
    const a2 = { ...a, naam: "A hier" }, b2 = { ...b, naam: "B daar" };
    const r = voegSamen({ tabs: [a2, b], settings, activeTabId: a.id }, basis, extern([a, b2]));
    expect(r.tabs.map((t) => t.naam)).toEqual(["A hier", "B daar"]);
    expect(r.activeTabId).toBe(a.id);
  });
  it("zet een hier gesloten klas niet terug en neemt een nieuwe klas over", () => {
    const c = newTab("C");
    expect(voegSamen({ tabs: [a], settings, activeTabId: a.id }, basis, extern([a, b, c])).tabs.map((t) => t.naam)).toEqual(["A", "C"]);
  });
  it("sluit een klas die elders gesloten is, behalve als er hier aan gewerkt is", () => {
    expect(voegSamen({ tabs: [a, b], settings, activeTabId: b.id }, basis, extern([a])).tabs).toEqual([a]);
    const b2 = { ...b, naam: "B hier" };
    expect(voegSamen({ tabs: [a, b2], settings, activeTabId: b.id }, basis, extern([a])).tabs).toEqual([a, b2]);
  });
});

describe("Eigen werk blijft staan", () => {
  beforeEach(() => useBoard.getState().hydrate(defaultState()));

  it("verschuift een eigen indeling niet bij een nieuw widget", () => {
    const s = useBoard.getState();
    s.addWidget("timer", { w: 400, h: 400 }, {});
    s.updateWidget(actief().widgets[0]!.id, { x: 20, y: 20, w: 400, h: 300 });
    const voor = { ...actief().widgets[0]! };
    s.addWidget("stoplicht", { w: 620, h: 440 }, {}, { w: 280, h: 300 });
    expect(actief().widgets[0]).toEqual(voor);
    const n = actief().widgets[1]!;
    expect(n.x >= voor.x + voor.w || n.y >= voor.y + voor.h).toBe(true);
  });
  it("zet de eigen indeling terug na Rangschikken", () => {
    const s = useBoard.getState();
    s.addWidget("timer", { w: 400, h: 400 }, {});
    s.updateWidget(actief().widgets[0]!.id, { x: 20, y: 20, w: 400, h: 300 });
    const oud = actief();
    s.arrangeAll();
    expect(actief().widgets[0]!.w).not.toBe(400);
    s.herstelIndeling(oud);
    expect(actief().widgets[0]).toMatchObject({ x: 20, y: 20, w: 400, h: 300 });
    expect(actief().arranged).toBe(false);
  });
  it("bewaart de namenlijst bij de klas", () => {
    const s = useBoard.getState();
    s.addWidget("namen", { w: 460, h: 380 }, { names: "" });
    s.updateData(actief().widgets[0]!.id, { names: "Anna\nBram" });
    s.removeWidget(actief().widgets[0]!.id);
    s.addWidget("namen", { w: 460, h: 380 }, { names: "" });
    expect(actief().widgets[0]!.data.names).toBe("Anna\nBram");
    expect(validateTab(JSON.parse(JSON.stringify(actief())))?.namen).toBe("Anna\nBram");
  });
});

describe("Tekening op een ander scherm", () => {
  it("schaalt mee met het tekenvlak", () => {
    const lijn = { tool: "pen" as const, color: "#111111", size: 8, vlak: [2000, 1000] as [number, number], points: [[1000, 500]] as [number, number][] };
    expect(schaalLijn(lijn, 1000, 500)).toMatchObject({ size: 4, points: [[500, 250]] });
    expect(schaalLijn(lijn, 2000, 1000)).toBe(lijn);
  });
});
