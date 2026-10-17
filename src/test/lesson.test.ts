import { describe, expect, it } from "vitest";
import { initialLessonRows, LESSON_DURATIONS, lessonDuration, resizeLesson, symbolPatch } from "@/sb/lesson";
import { REGISTRY } from "@/sb/registry";

describe("Lesplanning", () => {
  it("opent met drie activiteiten", () => {
    expect(REGISTRY["planning"]?.defaults()["rows"]).toHaveLength(3);
  });
  it("start op de huidige tijd, niet op een vast schooltijdstip", () => {
    const rows = initialLessonRows(new Date(2026, 9, 17, 11, 7));
    expect(rows.map((r) => r.time)).toEqual(["11:07", "11:22", "11:47"]);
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
    expect(resizeLesson(rows, 45, 60).map((r) => r.time)).toEqual(["10:00", "10:20", "10:53"]);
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
});