/** Browser-safe huisstijl helpers: één globale themakleur afgeleid naar primary/accent met leesbaar contrast. */
export const THEMES = [
  { id: "#1F4673", naam: "Melanchthon", accent: "#5FA3DB" },
  { id: "#62256C", naam: "Mavo Schiebroek", accent: "#F69320" },
  { id: "#D14600", naam: "Bergschenhoek", accent: "#E9593A" },
  { id: "#A85A0C", naam: "PORT", accent: "#E69735" },
  { id: "#1F5F3F", naam: "Bosgroen", accent: "#F2A93B" },
  { id: "#2E3440", naam: "Antraciet", accent: "#5FA3DB" },
] as const;
export const DEFAULT_THEME = "#1F4673";

export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
/** WCAG relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05); };
/** Wit of bijna-zwart, wat het beste leest op deze kleur. */
export const readableOn = (hex: string) => (contrast(hex, "#FFFFFF") >= contrast(hex, "#111827") ? "#FFFFFF" : "#111827");

function hueRotate(hex: string, deg: number): string {
  const [r, g, b] = rgb(hex);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let h = 0; const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + deg + 360) % 360;
  const S = Math.max(s, 0.6), L = 0.55, c = (1 - Math.abs(2 * L - 1)) * S, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = L - c / 2;
  const [R, G, B] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return "#" + [R, G, B].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function themeVars(hex: string) {
  const primary = isHex(hex) ? hex.toUpperCase() : DEFAULT_THEME;
  const accent = THEMES.find((t) => t.id === primary)?.accent ?? hueRotate(primary, 150);
  return { primary, primaryFg: readableOn(primary), accent, accentFg: readableOn(accent) };
}

export function applyTheme(hex: string, root: HTMLElement = document.documentElement) {
  const v = themeVars(hex);
  const set = (k: string, val: string) => root.style.setProperty(k, val);
  set("--primary", v.primary); set("--primary-foreground", v.primaryFg);
  set("--sidebar-primary", v.primary); set("--sidebar-primary-foreground", v.primaryFg);
  set("--ring", v.primary);
  set("--accent", v.accent); set("--accent-foreground", v.accentFg);
}
