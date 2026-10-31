import { describe, expect, it } from "vitest";
import { changeScore, scoreTeams, winners } from "@/sb/score";

describe("Sport en quiz", () => {
  it("biedt twee, drie of vier teams", () => {
    for (const n of [2, 3, 4]) expect(scoreTeams(n)).toHaveLength(n);
  });
  it("telt een, twee en drie punten op", () => {
    for (const n of [1, 2, 3]) expect(changeScore(scoreTeams(), "team-0", n)[0]?.score).toBe(n);
  });
  it("laat scores niet negatief worden", () => {
    expect(changeScore(scoreTeams(), "team-0", -1)[0]?.score).toBe(0);
  });
  it("toont beide winnaars bij gelijkspel", () => {
    const teams = scoreTeams().map((team) => ({ ...team, score: 3 }));
    expect(winners(teams).map((t) => t.id)).toEqual(["team-0", "team-1"]);
  });
  it("kiest de hoogste score als winnaar", () => {
    expect(winners(changeScore(scoreTeams(), "team-1", 2)).map((t) => t.id)).toEqual(["team-1"]);
  });
});