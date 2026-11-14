import { describe, expect, it } from "vitest";
import { elementPos, elementCat, tijdvakVoor, ELEMENTEN } from "@/sb/beta";
describe("beta-vakdata", () => {
  it("118 elementen", () => expect(ELEMENTEN).toHaveLength(118));
  it("plaatst elementen correct", () => {
    expect(elementPos(26)).toEqual([4, 8]); expect(elementPos(79)).toEqual([6, 11]);
    expect(elementPos(72)).toEqual([6, 4]); expect(elementPos(118)).toEqual([7, 18]); expect(elementPos(13)).toEqual([3, 13]);
  });
  it("categorieën", () => { expect(elementCat(26)).toBe("overgang"); expect(elementCat(10)).toBe("edelgas"); expect(elementCat(82)).toBe("metaal"); });
  it("tijdvak bij jaartal", () => { expect(tijdvakVoor(1600)).toBe(6); expect(tijdvakVoor(1599)).toBe(5); expect(tijdvakVoor(2026)).toBe(10); });
});
