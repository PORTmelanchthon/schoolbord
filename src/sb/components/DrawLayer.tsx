import { confirmDialog } from "./ConfirmDialog";
import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Highlighter, Pen, Trash2, Undo2, X, GripVertical } from "lucide-react";
import { useActiveTab, useBoard } from "../store";
import type { DrawTool, ShapeTool, Stroke } from "../types";
import { SHAPES, drawShape, isShape } from "./shapes";
import { HEADER_H } from "../geometry";
import { cn } from "@/lib/utils";

const COLORS = ["#111111", "#ffffff", "#00447C", "#EE257D", "#16a34a", "#dc2626"];
const SIZES = [3, 7, 14];

export function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke) {
  const pts = s.points as [number, number][];
  const P = (i: number) => pts[i]!;
  if (!pts.length) return;
  if (isShape(s.tool)) { drawShape(ctx, s.tool, P(0), P(pts.length - 1), s.color, s.size); return; }
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalCompositeOperation = s.tool === "gum" ? "destination-out" : "source-over";
  ctx.globalAlpha = s.tool === "marker" ? 0.35 : 1;
  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.tool === "marker" ? s.size * 3 : s.tool === "gum" ? s.size * 4 : s.size;
  ctx.beginPath();
  ctx.moveTo(P(0)[0], P(0)[1]);
  if (pts.length === 1) ctx.lineTo(P(0)[0] + 0.1, P(0)[1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (P(i)[0] + P(i + 1)[0]) / 2, my = (P(i)[1] + P(i + 1)[1]) / 2;
    ctx.quadraticCurveTo(P(i)[0], P(i)[1], mx, my);
  }
  if (pts.length > 1) ctx.lineTo(P(pts.length - 1)[0], P(pts.length - 1)[1]);
  ctx.stroke();
  ctx.restore();
}

export function DrawLayer() {
  const drawing = useBoard((s) => s.drawing);
  const tab = useActiveTab();
  const { setStrokes, setUI } = useBoard.getState();
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef<Stroke | null>(null);
  const [tool, setTool] = useState<DrawTool>("pen");
  const [color, setColor] = useState<string>(COLORS[2]!);
  const [size, setSize] = useState<number>(SIZES[1]!);
  const [tb, setTb] = useState({ x: 16, y: 16 });
  const tbDrag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  const redraw = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth, h = window.innerHeight - HEADER_H;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const s of tab.strokes) drawStroke(ctx, s);
    if (current.current) drawStroke(ctx, current.current);
  }, [tab.strokes]);

  useEffect(() => { redraw(); }, [redraw]);
  useEffect(() => { window.addEventListener("resize", redraw); return () => window.removeEventListener("resize", redraw); }, [redraw]);

  const pt = (e: React.PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10];
  };

  return (
    <>
      <canvas ref={canvas}
        className={cn("fixed inset-x-0 bottom-0 z-40", drawing ? "touch-none cursor-crosshair" : "pointer-events-none")}
        style={{ top: HEADER_H, width: "100vw", height: `calc(100vh - ${HEADER_H}px)` }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); current.current = { tool, color, size, points: [pt(e)] }; redraw(); }}
        onPointerMove={(e) => { const c = current.current; if (!c) return; if (isShape(c.tool)) c.points = [c.points[0]!, pt(e)]; else c.points.push(pt(e)); redraw(); }}
        onPointerUp={() => { if (current.current) { setStrokes([...tab.strokes, current.current]); current.current = null; } }}
        onPointerCancel={() => { current.current = null; redraw(); }}
      />
      {drawing && (
        <div className="fixed z-[55] flex flex-wrap items-center gap-1 rounded-2xl border bg-card/95 p-1.5 text-foreground shadow-[var(--sb-shadow)] backdrop-blur"
          style={{ left: tb.x, top: HEADER_H + tb.y, maxWidth: "calc(100vw - 32px)" }}>
          <span className="cursor-grab touch-none p-1 text-muted-foreground" aria-label="Werkbalk verslepen"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); tbDrag.current = { px: e.clientX, py: e.clientY, ...tb }; }}
            onPointerMove={(e) => { const d = tbDrag.current; if (!d) return; setTb({ x: Math.max(0, Math.min(window.innerWidth - 120, d.x + e.clientX - d.px)), y: Math.max(0, Math.min(window.innerHeight - HEADER_H - 60, d.y + e.clientY - d.py)) }); }}
            onPointerUp={() => (tbDrag.current = null)}>
            <GripVertical className="h-5 w-5" />
          </span>
          {([["pen", Pen, "Pen"], ["marker", Highlighter, "Markeerstift"], ["gum", Eraser, "Gum"]] as const).map(([t, I, l]) => (
            <TB key={t} active={tool === t} label={l} onClick={() => setTool(t)}><I className="h-5 w-5" /></TB>
          ))}
          <ShapePicker tool={tool} setTool={setTool} />
          <span className="mx-1 h-6 w-px bg-border" />
          {SIZES.map((s) => (
            <TB key={s} active={size === s} label={`Dikte ${s}`} onClick={() => setSize(s)}>
              <span className="rounded-full bg-current" style={{ width: s + 3, height: s + 3 }} />
            </TB>
          ))}
          <span className="mx-1 h-6 w-px bg-border" />
          {COLORS.map((c) => (
            <button key={c} aria-label={`Kleur ${c}`} onClick={() => { setColor(c); if (tool === "gum") setTool("pen"); }}
              className={cn("h-7 w-7 rounded-full border-2 transition", color === c ? "scale-110 border-primary ring-2 ring-primary/30" : "border-border")} style={{ background: c }} />
          ))}
          <span className="mx-1 h-6 w-px bg-border" />
          <TB label="Ongedaan maken" onClick={() => setStrokes(tab.strokes.slice(0, -1))}><Undo2 className="h-5 w-5" /></TB>
          <TB label="Alles wissen" onClick={() => { if (tab.strokes.length) confirmDialog("De hele tekening wissen?", { ok: "Wissen" }).then((ok) => { if (ok) setStrokes([]); }); }}><Trash2 className="h-5 w-5" /></TB>
          <TB label="Tekenen sluiten" onClick={() => setUI({ drawing: false })}><X className="h-5 w-5" /></TB>
        </div>
      )}
    </>
  );
}

function TB({ children, active, label, onClick }: { children: React.ReactNode; active?: boolean; label: string; onClick: () => void }) {
  return (
    <button aria-label={label} title={label} onClick={onClick}
      className={cn("flex h-9 w-9 items-center justify-center rounded-lg transition", active ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
      {children}
    </button>
  );
}

function ShapePicker({ tool, setTool }: { tool: DrawTool; setTool: (t: DrawTool) => void }) {
  const [open, setOpen] = useState(false);
  const cur = SHAPES.find((x) => x.id === tool);
  return (
    <div className="relative">
      <button aria-label="Vormen" title="Vormen (2D en 3D)" onClick={() => setOpen((o) => !o)}
        className={cn("flex h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold transition", cur ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
        <span className="text-lg leading-none">{cur?.icon ?? "◇"}</span>Vormen
      </button>
      {open && (
        <div className="absolute left-0 top-11 z-10 w-64 rounded-xl border bg-card p-2 shadow-[var(--sb-shadow)]">
          {(["2D", "3D"] as const).map((g) => (
            <div key={g} className="mb-1">
              <p className="px-1 text-xs font-bold text-muted-foreground">{g}</p>
              <div className="grid grid-cols-3 gap-1">
                {SHAPES.filter((x) => x.groep === g).map((x) => (
                  <button key={x.id} onClick={() => { setTool(x.id as ShapeTool); setOpen(false); }}
                    className={cn("flex flex-col items-center rounded-lg p-1 text-xs", tool === x.id ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                    <span className="text-xl leading-none">{x.icon}</span>{x.naam}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="px-1 text-xs text-muted-foreground">Sleep op het bord om de vorm te tekenen.</p>
        </div>
      )}
    </div>
  );
}
