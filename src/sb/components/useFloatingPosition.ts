import { uiZoom } from "../uiscale";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";

/** Keep movable tools reachable after dragging, resizing or expanding. */
export function useFloatingPosition() {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const constrain = useCallback((p: { x: number; y: number }) => {
    const r = ref.current?.getBoundingClientRect();
    return { x: Math.max(8, Math.min(window.innerWidth - (r?.width ?? 0) - 8, p.x)),
      y: Math.max(8, Math.min(window.innerHeight - (r?.height ?? 0) - 8, p.y)) };
  }, []);
  useEffect(() => {
    const clamp = () => setPosition(p => p ? constrain(p) : p);
    const observer = new ResizeObserver(clamp);
    if (ref.current) observer.observe(ref.current);
    window.addEventListener("resize", clamp);
    return () => { observer.disconnect(); window.removeEventListener("resize", clamp); };
  }, [constrain]);
  const handle = {
    onPointerDown: (e: PointerEvent) => {
      e.preventDefault();
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: r.left, y: r.top, px: e.clientX, py: e.clientY };
    },
    onPointerMove: (e: PointerEvent) => {
      const d = drag.current;
      if (d) setPosition(constrain({ x: d.x + e.clientX - d.px, y: d.y + e.clientY - d.py }));
    },
    onPointerUp: () => { drag.current = null; },
    onPointerCancel: () => { drag.current = null; },
  };
  // Positie in schermpixels; bij UI-zoom omrekenen naar CSS-pixels.
  const z = uiZoom();
  const style: CSSProperties = position ? { left: position.x / z, top: position.y / z, bottom: "auto", transform: "none", translate: "none" } : {};
  return { ref, handle, style, reset: () => setPosition(null) };
}