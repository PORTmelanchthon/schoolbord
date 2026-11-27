import { describe, expect, it } from "vitest";
import { canonicalWord, inappropriate, moderatedWords, remainingTime } from "@/sb/wordcloud";
import { projectBoardState, projectStudentState } from "@/sb/wordcloud.server";

const round = { id: "round", code: "4321", host_token: "a".repeat(48), question: "Test", word_limit: 3, filter_enabled: true, phase: "live", expires_at: new Date(Date.now() + 3600000).toISOString(), anonymous: false, share_words: false, question_number: 2 };
const submissions = [{ participant_id: "p1", text: "VOC", blocked: false, removed: false }, { participant_id: "p2", text: "voc", blocked: false, removed: false }, { participant_id: "p1", text: "kut", blocked: true, removed: false }];

describe("Woordwolk A–F regels", () => {
  it.each(["k.u.t", "k u t", "kuuut", "k4nk3r", "fuuuck"])("filter herkent %s", text => { expect(inappropriate(text)).toBe(true); });
  it("normale woorden worden niet tegengehouden", () => { expect(inappropriate("cultuur")).toBe(false); expect(inappropriate("VOC")).toBe(false); });
  it("geblokkeerde antwoorden tellen niet mee in het maximum", () => { expect(projectStudentState(round, "p1", 2, submissions, []).used).toBe(1); });
  it("VOC en voc tellen samen met oorspronkelijke schrijfwijze", () => { expect(projectBoardState(round, 2, submissions, []).words).toEqual([{ text: "VOC", count: 2 }]); });
  it("leerlingen zien standaard geen woorden van elkaar", () => { expect(projectStudentState(round, "p1", 2, submissions, []).words).toEqual([]); });
  it("verborgen woorden blijven buiten leerlingprojectie", () => { const hidden = { ...round, share_words: true, hidden_words: ["voc"] }; expect(projectStudentState(hidden, "p1", 2, submissions, []).words).toEqual([]); expect(projectBoardState(hidden, 2, submissions, []).hiddenWords).toEqual([{ text: "VOC", count: 2 }]); });
  it("herstellen brengt de woorden en telling terug", () => { expect(moderatedWords(submissions, [], []).visible).toEqual([{ text: "VOC", count: 2 }]); });
  it("samenvoegen telt beide woorden en stemmen op", () => { const subs = [...submissions, { participant_id: "p3", text: "Handel", blocked: false, removed: false }]; expect(moderatedWords(subs, [{ word: "voc" }], [], { voc: "handel" }).visible).toEqual([{ text: "Handel", count: 4 }]); });
  it("samenvoegen volgt eerdere samenvoegingen zonder lus", () => { expect(canonicalWord("VOC", { voc: "handel", handel: "zee" })).toBe("zee"); });
  it("wachtkamer geeft de vraag nog niet door", () => { const lobby = { ...round, phase: "lobby" }; expect(projectBoardState(lobby, 2, [], []).question).toBe(""); expect(projectStudentState(lobby, "p1", 2, [], []).phase).toBe("lobby"); });
  it("timer sluit de vraag automatisch", () => { const expired = { ...round, question_ends_at: new Date(Date.now() - 1000).toISOString() }; expect(projectStudentState(expired, "p1", 2, [], []).phase).toBe("closed"); });
  it("resterende tijd is secondennauwkeurig", () => { expect(remainingTime(61000, 0)).toBe("1:01"); expect(remainingTime(1000, 2000)).toBe("0:00"); });
  it("hosttoken blijft altijd privé", () => { expect(JSON.stringify(projectStudentState(round, "p1", 2, submissions, []))).not.toContain(round.host_token); });
});