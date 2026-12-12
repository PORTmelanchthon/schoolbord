import { describe, expect, it } from "vitest";
import { contrast, themeVars } from "../sb/theme";

describe("huisstijl", () => {
  it("navy keeps magenta accent and white text", () => {
    expect(themeVars("#1F4673")).toMatchObject({ primary: "#1F4673", accent: "#5FA3DB", primaryFg: "#FFFFFF" });
  });
  it("light custom colour gets dark text with readable contrast", () => {
    const v = themeVars("#FFE066");
    expect(v.primaryFg).toBe("#111827");
    expect(contrast(v.primary, v.primaryFg)).toBeGreaterThan(4.5);
  });
  it("invalid colour falls back to navy", () => {
    expect(themeVars("rood").primary).toBe("#1F4673");
  });
});
