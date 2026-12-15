import { beforeEach, describe, expect, it } from "vitest";
import { defaultState, useBoard, validateState } from "@/sb/store";

beforeEach(() => useBoard.getState().hydrate(defaultState()));

describe("Klassen opruimen en herstellen", () => {
  it("verwijdert alle borden naar één leeg Klas 1 en zet de huisstijl terug naar standaard", () => {
    const store = useBoard.getState();
    store.setSettings({ themakleur: "#a12255" });
    store.addTab();
    store.addWidget("timer", { w: 300, h: 250 }, { remaining: 300000 });
    store.setStrokes([{ tool: "pen", color: "#00447C", size: 7, points: [[1, 1]] }]);
    store.resetBoards();
    const state = useBoard.getState();
    expect(state.tabs).toHaveLength(1);
    expect(state.tabs[0]).toMatchObject({ naam: "Klas 1", widgets: [], strokes: [] });
    expect(state.activeTabId).toBe(state.tabs[0]?.id);
    expect(state.settings.themakleur).toBeUndefined();
    expect(state.settings.school).toBeUndefined();
  });
  it("maakt bij verwijderen van de laatste klas een nieuw leeg Klas 1", () => {
    const id = useBoard.getState().activeTabId;
    useBoard.getState().renameTab(id, "Klas 2");
    useBoard.getState().closeTab(id);
    expect(useBoard.getState().tabs).toHaveLength(1);
    expect(useBoard.getState().tabs[0]).toMatchObject({ naam: "Klas 1", widgets: [], strokes: [] });
    expect(useBoard.getState().activeTabId).not.toBe(id);
  });
  it("zet bij een schoolkeuze de standaardachtergrond om, maar laat eigen achtergronden staan", () => {
    const store = useBoard.getState();
    store.setSchool("schiebroek");
    let state = useBoard.getState();
    expect(state.settings.achtergrond).toBe("fris");
    expect(state.settings.themakleur).toBe("#62256C");
    expect(state.tabs[0]?.background).toBeUndefined();
    store.setBackground({ id: "wandkaart" });
    store.setSchool("melanchthon");
    state = useBoard.getState();
    expect(state.settings.achtergrond).toBe("fris");
    expect(state.settings.themakleur).toBe("#1F4673");
    expect(state.tabs[0]?.background?.id).toBe("wandkaart");
  });
  it("herstelt alle klassen met actieve klas en instellingen uit een gevalideerde back-up", () => {
    const store = useBoard.getState();
    store.addTab();
    store.renameTab(useBoard.getState().activeTabId, "3B");
    store.setSettings({ themakleur: "#a12255" });
    const state = useBoard.getState();
    const backup = validateState(JSON.parse(JSON.stringify({ version: 1, tabs: state.tabs, settings: state.settings, activeTabId: state.activeTabId })));
    if (!backup) throw new Error("Back-up ontbreekt");
    store.resetBoards();
    store.importBackup(backup);
    expect(useBoard.getState().tabs.map(t => t.naam)).toEqual(["Klas 1", "3B"]);
    expect(useBoard.getState().activeTabId).toBe(backup.activeTabId);
    expect(useBoard.getState().settings.themakleur).toBe("#a12255");
  });
});
describe("Bergschenhoek-huisstijl", () => {
  it("zet de oude, onjuiste themakleur om naar het officiële oranje", () => {
    const s = defaultState();
    s.settings.themakleur = "#b9442a";
    expect(validateState(JSON.parse(JSON.stringify(s)))?.settings.themakleur).toBe("#D14600");
  });
  it("school kiezen geeft het officiële oranje", () => {
    useBoard.getState().setSchool("bergschenhoek");
    expect(useBoard.getState().settings.themakleur).toBe("#D14600");
  });
});
