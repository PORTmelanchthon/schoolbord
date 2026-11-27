import { describe, it, expect } from "vitest";
import { approveParticipant, cloudWords, csvCell, inappropriate, joinRound, newRound, publicRound, removeWord, startRound, studentRound, submitWord, voteWord } from "@/sb/wordcloud";

function live() { const r = newRound("Wat denk je?", 3); joinRound(r, "a", "Anna"); approveParticipant(r, "a"); startRound(r); return r; }
describe("Woordwolk", () => {
  it("vereist vooraf goedkeuring van de naam", () => { const r = newRound("Test"); joinRound(r, "a", "Anna"); expect(startRound(r)).toBe(false); r.phase = "live"; expect(submitWord(r, "a", "water", "1")).toBeTruthy(); expect(r.submissions).toHaveLength(0); });
  it("houdt namen uit het publieke bord en leerlingbericht", () => { const r = live(); submitWord(r, "a", "water", "1"); expect(JSON.stringify(publicRound(r))).not.toContain("Anna"); expect(JSON.stringify(studentRound(r, "a"))).not.toContain("Anna"); expect(publicRound(r).words).toEqual([{ text: "water", count: 1 }]); });
  it("accepteert één tot drie woorden per antwoord", () => { const r = live(); expect(submitWord(r, "a", "zon water lucht", "1")).toBeNull(); expect(submitWord(r, "a", "een twee drie vier", "2")).toBeTruthy(); expect(r.submissions).toHaveLength(1); });
  it("beperkt elke leerling tot drie inzendingen", () => { const r = live(); for (const w of ["zon", "water", "lucht"]) expect(submitWord(r, "a", w, w)).toBeNull(); expect(submitWord(r, "a", "aarde", "4")).toBeTruthy(); expect(r.submissions).toHaveLength(3); });
  it("maakt herhaalde woorden groter en behoudt de oorspronkelijke hoofdletters", () => { const r = live(); r.people.push({ id: "b", name: "Ben", approved: true, connected: true }); submitWord(r, "a", " Water ", "1"); submitWord(r, "b", "water", "2"); expect(cloudWords(r)).toEqual([{ text: "Water", count: 2 }]); });
  it("houdt scheldwoorden alleen in het privéoverzicht", () => { const r = live(); expect(inappropriate("k4nker")).toBe(true); expect(submitWord(r, "a", "kut", "1")).toBeTruthy(); expect(cloudWords(r)).toEqual([]); expect(r.submissions[0]?.blocked).toBe(true); });
  it("laat elke leerling een woord slechts één keer kiezen", () => { const r = live(); r.people.push({ id: "b", name: "Ben", approved: true, connected: true }); submitWord(r, "a", "water", "1"); expect(voteWord(r, "b", "water")).toBeNull(); expect(voteWord(r, "b", "water")).toBeTruthy(); expect(cloudWords(r)[0]?.count).toBe(2); });
  it("sluit aanmelden zodra de woordronde begint", () => { const r = live(); expect(joinRound(r, "b", "Ben")).toBeTruthy(); expect(r.people).toHaveLength(1); });
  it("accepteert niets nadat de docent sluit", () => { const r = live(); r.phase = "closed"; expect(submitWord(r, "a", "water", "1")).toBeTruthy(); expect(joinRound(r, "b", "Ben")).toBeTruthy(); expect(r.submissions).toHaveLength(0); });
  it("verwijdert woorden en stemmen samen", () => { const r = live(); submitWord(r, "a", "water", "1"); removeWord(r, "water"); expect(cloudWords(r)).toEqual([]); expect(r.submissions[0]?.removed).toBe(true); });
  it("voorkomt formule-injectie bij export", () => { expect(csvCell("=SUM(A1)")).toBe('"\'=SUM(A1)"'); expect(csvCell('een "woord"')).toBe('"een ""woord"""'); });
});