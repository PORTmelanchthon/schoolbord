// Slepen en knijpen op kaarten (muis, pen en touch), gedeeld door de wereldkaart en de topografiekaart.
// Werkt met een view {k, x, y}: de inhoud staat getekend als translate(x y) scale(k) in een viewBox van W x H.
import { useRef } from "react";
import type React from "react";

export type View = { k: number; x: number; y: number };
export type Pas = "meet" | "slice";

/** Schaal en verschuiving van een viewBox W x H in een vak (preserveAspectRatio xMidYMid meet of slice). */
export function vakSchaal(r: { left: number; top: number; width: number; height: number }, W: number, H: number, pas: Pas) {
  const s = pas === "meet" ? Math.min(r.width / W, r.height / H) : Math.max(r.width / W, r.height / H);
  return { s, ox: r.left + (r.width - W * s) / 2, oy: r.top + (r.height - H * s) / 2 };
}

/** Schermpunt naar viewBox-coördinaten. */
export function naarViewBox(cx: number, cy: number, r: { left: number; top: number; width: number; height: number }, W: number, H: number, pas: Pas) {
  const { s, ox, oy } = vakSchaal(r, W, H, pas);
  return [(cx - ox) / s, (cy - oy) / s] as const;
}

/**
 * Nieuwe view na een beweging van één of twee vingers (in viewBox-coördinaten).
 * Eén vinger: schuiven. Twee vingers: het punt onder het oude midden komt onder het nieuwe midden,
 * en de afstand tussen de vingers bepaalt de zoom. Zo blijft de kaart precies onder de vingers.
 */
export function gebaar(v: View, oud: [number, number][], nieuw: [number, number][], kMin: number, kMax: number): View {
  if (oud.length === 1 || nieuw.length === 1) {
    const [a] = oud, [b] = nieuw;
    return { k: v.k, x: v.x + b![0] - a![0], y: v.y + b![1] - a![1] };
  }
  const [a0, b0] = oud as [[number, number], [number, number]];
  const [a1, b1] = nieuw as [[number, number], [number, number]];
  const m0 = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2], m1 = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2];
  const d0 = Math.hypot(a0[0] - b0[0], a0[1] - b0[1]), d1 = Math.hypot(a1[0] - b1[0], a1[1] - b1[1]);
  const k = Math.min(kMax, Math.max(kMin, v.k * (d0 > 0 ? d1 / d0 : 1)));
  const px = (m0[0]! - v.x) / v.k, py = (m0[1]! - v.y) / v.k; // kaartpunt onder het oude midden
  return { k, x: m1[0]! - px * k, y: m1[1]! - py * k };
}

type Opties = {
  svg: React.RefObject<SVGSVGElement | null>;
  W: number; H: number; pas: Pas;
  kMin?: number; kMax?: number;
  view: () => View;
  zet: (v: View) => void; // moet zelf begrenzen
};

/** Pointer-handlers voor slepen en knijpen. `bewogen()` is true direct na een sleep, om een klik te negeren. */
export function useKaartGebaren({ svg, W, H, pas, kMin = 1, kMax = 12, view, zet }: Opties) {
  const vingers = useRef(new Map<number, [number, number]>());
  const start = useRef<[number, number] | null>(null);
  const bewogen = useRef(false);
  const vb = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return naarViewBox(e.clientX, e.clientY, r, W, H, pas) as unknown as [number, number];
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (!svg.current) return;
    if (vingers.current.size === 0) { bewogen.current = false; start.current = [e.clientX, e.clientY]; }
    vingers.current.set(e.pointerId, vb(e));
    if (vingers.current.size >= 2) bewogen.current = true; // knijpen is nooit een tik
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!svg.current || !vingers.current.has(e.pointerId)) return;
    if (!bewogen.current) {
      const s = start.current;
      if (s && Math.hypot(e.clientX - s[0], e.clientY - s[1]) < 6) return;
      bewogen.current = true;
    }
    try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* al losgelaten */ }
    const ids = [...vingers.current.keys()].slice(0, 2);
    const oud = ids.map((i) => vingers.current.get(i)!);
    vingers.current.set(e.pointerId, vb(e));
    if (!ids.includes(e.pointerId)) return;
    const nieuw = ids.map((i) => vingers.current.get(i)!);
    zet(gebaar(view(), oud, nieuw, kMin, kMax));
  };
  const los = (e: React.PointerEvent) => {
    vingers.current.delete(e.pointerId);
    if (vingers.current.size === 0) setTimeout(() => { if (vingers.current.size === 0) { start.current = null; bewogen.current = false; } }, 0);
  };
  return {
    handlers: { onPointerDown, onPointerMove, onPointerUp: los, onPointerCancel: los },
    bewogen: () => bewogen.current,
    /** Schermpunt (bv. van een wielgebeurtenis) naar viewBox-coördinaten. */
    punt: (cx: number, cy: number) => naarViewBox(cx, cy, svg.current!.getBoundingClientRect(), W, H, pas),
  };
}
