import { describe, expect, it } from "vitest";
import { documentWidth, sectionScroll } from "../sb/viewer";

describe("document reading", () => {
  it("fills the available width for a portrait page without turning the text", () => {
    expect(documentWidth("width", 1200, 600, 210 / 297, 1)).toBe(1200);
  });
  it("fits a whole portrait page inside the available height", () => {
    expect(documentWidth("page", 1200, 600, 210 / 297, 1)).toBeCloseTo(424.2424);
  });
  it("enlarges the actual document for scrollable zoom", () => {
    expect(documentWidth("width", 1200, 600, 210 / 297, 1.5)).toBe(1800);
  });
  it("advances with overlap and stops at the end of the document", () => {
    expect(sectionScroll(0, 600, 1697, 1)).toBe(480);
    expect(sectionScroll(960, 600, 1697, 1)).toBe(1097);
  });
  it("returns towards the previous section and stops at the beginning", () => {
    expect(sectionScroll(960, 600, 1697, -1)).toBe(480);
    expect(sectionScroll(100, 600, 1697, -1)).toBe(0);
  });
});