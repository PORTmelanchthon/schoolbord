import { describe, expect, it } from "vitest";
import { rowsFromMinutes, activityMinutes, shortenLesson, skipPhase, extendFinished, insertActivity, removeActivity, resumeLesson, extendLesson, lessonPhase } from "../sb/lesson";

const base = (start = "08:30") => rowsFromMinutes(start, [
  { id: "a", icon: "presentatie", text: "Instructie", minutes: 10 },
  { id: "b", icon: "stilte", text: "Zelfstandig", minutes: 25 },
  { id: "c", icon: "opruimen", text: "Afsluiting", minutes: 10 },
]);

describe("lesplanning tijdens de les", () => {
  it("−5 maakt de huidige activiteit nooit korter dan verstreken + 1 min", () => {
    const r = shortenLesson(base(), "08:30", 0, 8);
    expect(activityMinutes(r, "08:30")).toEqual([9, 25, 10]);
    expect(activityMinutes(shortenLesson(base(), "08:30", 0, 2), "08:30")).toEqual([5, 25, 10]);
  });
  it("+5 verlengt de huidige en schuift de rest", () => {
    expect(extendLesson(base(), 1).map((r) => r.time)).toEqual(["08:40", "09:10", "09:20"]);
  });
  it("Volgende beëindigt de huidige activiteit nu", () => {
    const r = skipPhase(base(), "08:30", 0, 4);
    expect(r.map((x) => x.time)).toEqual(["08:34", "08:59", "09:09"]);
    expect(lessonPhase(r, "08:30", 4).index).toBe(1);
  });
  it("activiteit toevoegen komt direct na de huidige", () => {
    const r = insertActivity(base(), "08:30", 0, { id: "n", icon: "video", text: "Video", minutes: 5 });
    expect(r.map((x) => x.id)).toEqual(["a", "n", "b", "c"]);
    expect(r[0]!.time).toBe("08:40");
  });
  it("activiteit verwijderen laat eerdere tijden staan", () => {
    const r = removeActivity(base(), "08:30", "b");
    expect(r.map((x) => x.time)).toEqual(["08:40", "08:50"]);
  });
  it("pauzeren en hervatten schuift huidige en komende activiteiten", () => {
    expect(resumeLesson(base(), 1, 3 * 60000).map((x) => x.time)).toEqual(["08:40", "09:08", "09:18"]);
  });
  it("na Les afgerond kan de docent 5 minuten uitlopen", () => {
    const r = extendFinished(base(), "08:30", 50);
    expect(r.at(-1)!.time).toBe("09:25");
    expect(lessonPhase(r, "08:30", 50).index).toBe(2);
  });
  it("lessen over middernacht", () => {
    const r = base("23:50");
    expect(r.map((x) => x.time)).toEqual(["00:00", "00:25", "00:35"]);
    expect(lessonPhase(r, "23:50", 15).index).toBe(1);
    expect(extendLesson(r, 0).map((x) => x.time)).toEqual(["00:05", "00:30", "00:40"]);
  });
});
