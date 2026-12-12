import { describe, expect, it } from "vitest";
import { armPunt, draaiHoek, rondDraai, naarLokaal, naarWereld, projecteer, snapRand, type MeetStand } from "@/sb/meet";

const s: MeetStand = { vorm: "geo", x: 500, y: 400, rot: 0, arm: 60 };
describe("meetgereedschap", () => {
  it("rekent heen en terug tussen lokaal en wereld", () => {
    const d = { ...s, rot: 37 };
    const [x, y] = naarLokaal(d, naarWereld(d, [120, -40]));
    expect(x).toBeCloseTo(120); expect(y).toBeCloseTo(-40);
  });
  it("snapt op de schuine zijde als de stift er vlak onder begint", () => {
    const r = snapRand(s, [520, 410]);
    expect(r?.[0][1]).toBeCloseTo(400); expect(r?.[1][1]).toBeCloseTo(400);
    expect(projecteer([600, 420], r![0], r![1]).punt[1]).toBeCloseTo(400);
  });
  it("snapt niet als de stift ver weg begint", () => {
    expect(snapRand(s, [500, 600])).toBeNull();
  });
  it("snapt op een rechthoekszijde", () => {
    const r = snapRand(s, [370, 270]); // midden van linker zijde ligt op (370,270)
    expect(r).not.toBeNull();
    expect(r![1][1]).toBeCloseTo(140);
  });
  it("geeft de draaihoek als 0–179", () => {
    expect(draaiHoek(0)).toBe(0); expect(draaiHoek(-30)).toBe(30); expect(draaiHoek(30)).toBe(150);
  });
  it("klikt draaien vast op 15°-stappen", () => {
    expect(rondDraai(44)).toBe(45); expect(rondDraai(41)).toBe(41); expect(rondDraai(-89.4)).toBe(-90);
  });
  it("snapt langs de arm van de gradenboog", () => {
    const b: MeetStand = { vorm: "boog", x: 0, y: 0, rot: 0, arm: 90 };
    const [ax, ay] = armPunt(90, 100);
    expect(ax).toBeCloseTo(0); expect(ay).toBeCloseTo(-100);
    expect(snapRand(b, [5, -150])).not.toBeNull();
  });
});
