import { describe, expect, it } from "vitest";
import { computeCloudWords, isValidPinCode, validateStudentName, validateWordSubmission, wordsToCsv } from "@/sb/wordcloud";
import { projectBoardState, projectStudentState, safeEqual } from "@/sb/wordcloud.server";

const baseRound = {
  id: "r1",
  code: "4829",
  host_token: "a".repeat(48),
  question: "Waar denk je aan bij water?",
  word_limit: 3,
  filter_enabled: true,
  phase: "live",
  expires_at: new Date(Date.now() + 30 * 60000).toISOString(),
};

describe("Woordwolk Cloud-projecties en validatie", () => {
  it("accepteert alleen 4-cijferige pincodes", () => {
    expect(isValidPinCode("4829")).toBe(true);
    expect(isValidPinCode("0000")).toBe(true);
    expect(isValidPinCode("482")).toBe(false);
    expect(isValidPinCode("482a")).toBe(false);
    expect(isValidPinCode("48290")).toBe(false);
  });

  it("weert ongeldige namen en scheldwoorden, accepteert voornaam met letter", () => {
    expect(validateStudentName("Anna B.")).toBeNull();
    expect(validateStudentName("")).toBeTruthy();
    expect(validateStudentName("kut")).toBeTruthy();
    expect(validateStudentName("a".repeat(33))).toBeTruthy();
  });

  it("normaliseert inzendingen en weigert meer dan drie woorden", () => {
    expect(validateWordSubmission("  Zon  en  Zee ")).toEqual({ normalized: "zon en zee" });
    expect("error" in validateWordSubmission("een twee drie vier")).toBe(true);
    expect("error" in validateWordSubmission("   ")).toBe(true);
  });

  it("houdt host_token en leerlingnamen volledig uit bord- en leerlingprojecties", () => {
    const subs = [{ participant_id: "p1", text: "rivier", blocked: false, removed: false }];
    const votes = [{ participant_id: "p2", word: "rivier" }];
    const board = projectBoardState(baseRound, 2, subs, votes);
    const student = projectStudentState(baseRound, "p1", 2, subs, votes);
    expect(board.words).toEqual([{ text: "rivier", count: 2 }]);
    expect(JSON.stringify(board)).not.toContain(baseRound.host_token);
    expect(JSON.stringify(student)).not.toContain(baseRound.host_token);
    expect(student.used).toBe(1);
    expect(student.voted).toContain("rivier");
  });

  it("markeert een verlopen ronde automatisch als gesloten", () => {
    const expired = { ...baseRound, expires_at: new Date(Date.now() - 1000).toISOString() };
    expect(projectBoardState(expired, 0, [], []).phase).toBe("closed");
    expect(projectStudentState(expired, "p1", 0, [], []).phase).toBe("closed");
  });

  it("vergelijkt tokens in constante tijd en telt verwijderde/geblokkeerde woorden niet mee", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "ab")).toBe(false);
    const words = computeCloudWords(
      [
        { text: "regen", blocked: false, removed: false },
        { text: "kut", blocked: true, removed: false },
        { text: "weg", blocked: false, removed: true },
      ],
      [{ word: "regen" }, { word: "weg" }],
    );
    expect(words).toEqual([{ text: "regen", count: 2 }]);
    expect(wordsToCsv(words)).toContain('"regen";2');
  });
});