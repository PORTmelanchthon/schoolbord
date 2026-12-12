/**
 * Automatische vergroting voor grote schermen (bijv. een 4K-digibord op 100% schaal).
 * We zetten CSS `zoom` op <html>. Let op: pointer-coördinaten (clientX) en getBoundingClientRect
 * zijn dan in schermpixels, terwijl `left/top/width` in CSS-pixels gaan. Gebruik daarom
 * `uiZoom()`, `viewW()` en `viewH()` in plaats van window.innerWidth/innerHeight.
 */
export const BASIS_W = 1920;
export const BASIS_H = 1080;

/** 1 voor gewone schermen; 1.25, 1.5, … als het scherm veel groter is dan 1920×1080. */
export function autoZoom(w: number, h: number): number {
  const s = Math.min(w / BASIS_W, h / BASIS_H);
  return s >= 1.25 ? Math.floor(s * 4) / 4 : 1;
}

export function uiZoom(): number {
  if (typeof document === "undefined") return 1;
  const z = parseFloat(document.documentElement.style.zoom || "1");
  return Number.isFinite(z) && z > 0 ? z : 1;
}

/** Breedte en hoogte van het venster in CSS-pixels (na zoom). */
export const viewW = () => (typeof window === "undefined" ? 1280 : window.innerWidth / uiZoom());
export const viewH = () => (typeof window === "undefined" ? 800 : window.innerHeight / uiZoom());

export function applyUiZoom(): number {
  const z = autoZoom(window.innerWidth, window.innerHeight);
  const root = document.documentElement;
  root.style.zoom = z === 1 ? "" : String(z);
  root.style.setProperty("--sb-zoom", String(z));
  return z;
}
