import { describe, expect, it } from "vitest";
import { initialLessonRows, LESSON_DURATIONS, lessonDuration, resizeLesson, symbolPatch, lessonPhase, extendLesson, migrateLessonRows, validLesson } from "@/sb/lesson";
import { REGISTRY } from "@/sb/registry";

describe("Lesplanning", () => {
  it("opent met drie activiteiten", () => {
    expect(REGISTRY["planning"]?.defaults()["rows"]).toHaveLength(3);
  });
  it("start op de huidige tijd, niet op een vast schooltijdstip", () => {
    const rows = initialLessonRows(new Date(2026, 9, 17, 11, 7));
    expect(rows.map((r) => r.time)).toEqual(["11:22", "11:47", "11:52"]);
  });
  it("gebruikt standaard 45 minuten", () => {
    expect(REGISTRY["planning"]?.defaults()["duration"]).toBe(45);
    expect(lessonDuration(undefined)).toBe(45);
  });
  it("biedt 45, 60 en 75 minuten", () => {
    expect([...LESSON_DURATIONS]).toEqual([45, 60, 75]);
    for (const d of LESSON_DURATIONS) expect(lessonDuration(d)).toBe(d);
  });
  it("past tijden aan als de lesduur verandert", () => {
    const rows = initialLessonRows(new Date(2026, 9, 17, 10, 0));
    expect(resizeLesson(rows, 45, 60).map((r) => r.time)).toEqual(["10:20", "10:53", "11:00"]);
  });
  it("vult standaardtekst in bij een symboolkeuze", () => {
    const row = initialLessonRows()[0];
    if (!row) throw new Error("Missing initial row");
    expect(symbolPatch(row, "boek", "Lezen", ["Instructie"])).toEqual({ icon: "boek", text: "Lezen" });
  });
  it("behoudt zelfgeschreven tekst bij een symboolkeuze", () => {
    const row = initialLessonRows()[0];
    if (!row) throw new Error("Missing initial row");
    expect(symbolPatch({ ...row, text: "Hoofdstuk 3" }, "boek", "Lezen", ["Instructie"])).toEqual({ icon: "boek" });
  });
  const phases = ["13:05", "13:20", "13:30"].map((time, i) => ({ id: String(i), time, icon: "boek", text: "Fase", done: false }));
  it("toont om 13:00 nog 5 minuten tot eindtijd 13:05", () => {
    expect(lessonPhase(phases, "13:00", 0)).toMatchObject({ index: 0, remaining: 5 });
  });
  it("gaat om 13:05 door naar zelfstandig werken tot 13:20", () => {
    expect(lessonPhase(phases, "13:00", 5)).toMatchObject({ index: 1, remaining: 15 });
  });
  it("rondt om 13:30 de les af", () => {
    expect(lessonPhase(phases, "13:00", 30).index).toBe(-1);
  });
  it("verlengt actieve en volgende fasen met vijf minuten", () => {
    expect(extendLesson(phases, 1).map((r) => r.time)).toEqual(["13:05", "13:25", "13:35"]);
  });
  it("zet oude starttijden om naar eindtijden zonder tekst te verliezen", () => {
    expect(migrateLessonRows(phases, 45).map((r) => r.time)).toEqual(["13:20", "13:30", "13:50"]);
  });
  it("weigert eindtijden buiten volgorde", () => {
    expect(validLesson([...phases].reverse(), "13:00")).toBe(false);
    expect(validLesson(phases, "13:00")).toBe(true);
  });
  it("telt een les over middernacht goed af", () => {
    expect(lessonPhase([{ ...phases[0], id: "midnight", time: "00:05", icon: "boek", text: "Fase", done: false }], "23:55", 5).remaining).toBe(5);
  });
});