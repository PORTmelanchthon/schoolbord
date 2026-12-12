import { describe, expect, it } from "vitest";
import { initialLessonRows, nextQuarter, lessonTotal, shiftLesson, rowsFromMinutes, lessonPhase, extendLesson, migrateLessonRows, validLesson } from "@/sb/lesson";
import { REGISTRY } from "@/sb/registry";

describe("Lesplanning", () => {
  it("opent met drie activiteiten", () => {
    expect(REGISTRY["planning"]?.defaults()["rows"]).toHaveLength(3);
  });
  it("kiest standaard het eerstvolgende hele uur of kwartier", () => {
    expect(nextQuarter(new Date(2026, 9, 17, 8, 7))).toBe("08:15");
    expect(nextQuarter(new Date(2026, 9, 17, 8, 50))).toBe("09:00");
  });
  it("lesduur is de som van de activiteiten", () => {
    const rows = rowsFromMinutes("08:30", [{ icon: "a", text: "A", minutes: 10 }, { icon: "b", text: "B", minutes: 25 }, { icon: "c", text: "C", minutes: 10 }]);
    expect(lessonTotal(rows, "08:30")).toBe(45);
    expect(rows.at(-1)?.time).toBe("09:15");
  });
  it("begintijd verschuiven behoudt de minuten per activiteit", () => {
    const rows = initialLessonRows("08:30");
    expect(shiftLesson(rows, "08:30", "08:31").map((r) => r.time)).toEqual(["08:41", "09:06", "09:16"]);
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
import { moveActivity as moveAct, rowsFromMinutes as rfm, activityMinutes as am } from "@/sb/lesson";
describe("moveActivity", () => {
  it("verplaatst en houdt de duur per activiteit", () => {
    const rows = rfm("09:00", [{ icon: "a", text: "A", minutes: 10 }, { icon: "b", text: "B", minutes: 20 }, { icon: "c", text: "C", minutes: 5 }]);
    const out = moveAct(rows, "09:00", 0, 2);
    expect(out.map((r) => r.text)).toEqual(["B", "C", "A"]);
    expect(am(out, "09:00")).toEqual([20, 5, 10]);
    expect(out.at(-1)!.time).toBe("09:35");
    expect(out.map((r) => r.id)).toEqual([rows[1]!.id, rows[2]!.id, rows[0]!.id]);
  });
  it("negeert ongeldige indexen", () => {
    const rows = rfm("09:00", [{ icon: "a", text: "A", minutes: 10 }]);
    expect(moveAct(rows, "09:00", 0, 3)).toBe(rows);
  });
});
