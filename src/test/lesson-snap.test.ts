import { describe, expect, it } from "vitest";
import { stepDown5, stepUp5 } from "@/sb/lesson";
describe("lesplanning 5-minuten stappen", () => {
  it("−5 gaat naar het vorige 5-tal en nooit onder 5", () => {
    expect(stepDown5(10)).toBe(5); expect(stepDown5(5)).toBe(5); expect(stepDown5(6)).toBe(5); expect(stepDown5(12)).toBe(10);
  });
  it("+5 gaat naar het volgende 5-tal, ook vanaf een scheef getal", () => {
    expect(stepUp5(1)).toBe(5); expect(stepUp5(6)).toBe(10); expect(stepUp5(10)).toBe(15); expect(stepUp5(120)).toBe(120);
  });
});
