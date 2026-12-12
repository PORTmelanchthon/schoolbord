import { describe, expect, it } from "vitest";
import { autoZoom } from "@/sb/uiscale";

describe("autoZoom", () => {
  it("laat gewone schermen ongemoeid", () => {
    expect(autoZoom(1280, 800)).toBe(1);
    expect(autoZoom(1920, 1080)).toBe(1);
    expect(autoZoom(2256, 1504)).toBe(1);
  });
  it("vergroot grote schermen in stappen van 0,25", () => {
    expect(autoZoom(2560, 1440)).toBe(1.25);
    expect(autoZoom(3840, 2160)).toBe(2);
    expect(autoZoom(3200, 1800)).toBe(1.5);
  });
});
