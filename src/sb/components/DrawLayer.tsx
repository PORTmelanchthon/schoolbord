import { uiZoom, viewH, viewW } from "../uiscale";
import { confirmDialog } from "./ConfirmDialog";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Eraser, Highlighter, Pen, Trash2, Undo2, X, MousePointer2 } from "lucide-react";
import { useActiveTab, useBoard } from "../store";
import type { DrawTool, ShapeTool, Stroke } from "../types";
import { SHAPES, drawShape, isShape } from "./shapes";
import { HEADER_H } from "../geometry";
import { cn } from "@/lib/utils";
import { MeetOverlay } from "./MeetOverlay";
import { projecteer, snapRand, type MeetStand, type MeetVorm } from "../meet";

const COLORS = ["#111111", "#ffffff", "#00447C", "#EE257D", "#16a34a", "#dc2626"];
const SIZES = [3, 7, 14];

export function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke) {
  const pts = s.points as [number, number][];
  const P = (i: number): [number, number] => pts[i] ?? [0, 0];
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
  const [color, setColor] = useState<string>(COLORS[2] ?? "#00447C");
  const [size, setSize] = useState<number>(SIZES[1] ?? 7);
  const [toolsHost, setToolsHost] = useState<HTMLElement | null>(null);
  const [interact, setInteract] = useState(false);
  const [meet, setMeet] = useState<MeetStand | null>(null);
  const rand = useRef<[[number, number], [number, number]] | null>(null);
  const toggleMeet = (vorm: MeetVorm) => setMeet((m) => m?.vorm === vorm ? null : {
    vorm, rot: 0, arm: 60, x: viewW() / 2, y: Math.min(viewH() - HEADER_H - 90, (viewH() - HEADER_H) * 0.58),
  });
  useEffect(() => { setToolsHost(document.getElementById("sb-draw-tools")); if (!drawing) setInteract(false); }, [drawing]);

  const redraw = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = viewW(), h = viewH() - HEADER_H;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const s of tab.strokes) drawStroke(ctx, s);
    if (current.current) drawStroke(ctx, current.current);
  }, [tab.strokes]);

  useEffect(() => { redraw(); }, [redraw]);
  useEffect(() => { window.addEventListener("resize", redraw); return () => window.removeEventListener("resize", redraw); }, [redraw]);

  const pt = (e: React.PointerEvent): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect(), k = uiZoom();
    return [Math.round(((e.clientX - r.left) / k) * 10) / 10, Math.round(((e.clientY - r.top) / k) * 10) / 10];
  };

  return (
    <>
      <canvas ref={canvas}
        className={cn("fixed inset-x-0 bottom-0 z-40", drawing && !interact ? "touch-none cursor-crosshair" : "pointer-events-none")}
        style={{ top: HEADER_H, width: "calc(100vw/var(--sb-zoom,1))", height: `calc((100vh/var(--sb-zoom,1)) - ${HEADER_H}px)` }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = pt(e);
          // pen of markeerstift die vlak naast de liniaalrand begint, tekent recht langs die rand
          rand.current = meet && (tool === "pen" || tool === "marker") ? snapRand(meet, p) : null;
          current.current = { tool, color, size, points: [rand.current ? langs(p, rand.current) : p] };
          redraw();
        }}
        onPointerMove={(e) => {
          const c = current.current; if (!c) return;
          const p = pt(e);
          if (rand.current) c.points = [c.points[0] ?? p, langs(p, rand.current)];
          else if (isShape(c.tool)) c.points = [c.points[0] ?? p, p]; else c.points.push(p);
          redraw();
        }}
        onPointerUp={() => { if (current.current) { setStrokes([...tab.strokes, current.current]); current.current = null; rand.current = null; } }}
        onPointerCancel={() => { current.current = null; rand.current = null; redraw(); }}
      />
      {drawing && meet && <MeetOverlay stand={meet} zet={setMeet} sluit={() => setMeet(null)} />}
      {drawing && toolsHost && createPortal(
        <div className="flex flex-wrap items-center justify-center gap-1 border-t p-1.5 text-foreground">
          <TB active={interact} label="Widgets bedienen" onClick={() => setInteract(v => !v)}><MousePointer2 className="h-5 w-5" /></TB>
          {([["pen", Pen, "Pen"], ["marker", Highlighter, "Markeerstift"], ["gum", Eraser, "Gum"]] as const).map(([t, I, l]) => (
            <TB key={t} active={tool === t} label={l} onClick={() => { setTool(t); setInteract(false); }}><I className="h-5 w-5" /></TB>
          ))}
          <ShapePicker tool={tool} setTool={(t) => { setTool(t); setInteract(false); }} />
          <span className="mx-1 h-6 w-px bg-border" />
          <TB active={meet?.vorm === "geo"} label="Geodriehoek" onClick={() => toggleMeet("geo")}><GeoIcoon /></TB>
          <TB active={meet?.vorm === "boog"} label="Gradenboog" onClick={() => toggleMeet("boog")}><BoogIcoon /></TB>
          <span className="mx-1 h-6 w-px bg-border" />
          {SIZES.map((s) => (
            <TB key={s} active={size === s} label={`Dikte ${s}`} onClick={() => setSize(s)}>
              <span className="rounded-full bg-current" style={{ width: s + 3, height: s + 3 }} />
            </TB>
          ))}
          <span className="mx-1 h-6 w-px bg-border" />
          {COLORS.map((c) => (
            <Button variant="ghost" key={c} aria-label={`Kleur ${c}`} onClick={() => { setInteract(false); setColor(c); if (tool === "gum") setTool("pen"); }}
              className={cn("h-11 w-11 rounded-full border-2 p-2 transition", color === c ? "scale-110 border-primary ring-2 ring-primary/30" : "border-border")} style={{ background: c }} />
          ))}
          <span className="mx-1 h-6 w-px bg-border" />
          <TB label="Ongedaan maken" onClick={() => setStrokes(tab.strokes.slice(0, -1))}><Undo2 className="h-5 w-5" /></TB>
          <TB label="Alles wissen" onClick={() => { if (tab.strokes.length) confirmDialog("De hele tekening wissen?", { ok: "Wissen" }).then((ok) => { if (ok) setStrokes([]); }); }}><Trash2 className="h-5 w-5" /></TB>
          <Button variant="ghost" onClick={() => setUI({ drawing: false })} className="ml-1 h-11 gap-2 rounded-xl bg-primary px-4 text-[15px] font-semibold text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"><X className="!h-5 !w-5" />Klaar</Button>
        </div>, toolsHost
      )}
    </>
  );
}

/** Punt p op de rand gelegd, niet verder dan net voorbij de uiteinden. */
function langs(p: [number, number], [a, b]: [[number, number], [number, number]]): [number, number] {
  const { t } = projecteer(p, a, b), k = Math.max(-0.02, Math.min(1.02, t));
  return [Math.round((a[0] + (b[0] - a[0]) * k) * 10) / 10, Math.round((a[1] + (b[1] - a[1]) * k) * 10) / 10];
}

function GeoIcoon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <path d="M2 18h20L12 8z" /><path d="M8.5 18a3.5 3.5 0 0 1 7 0" />
    </svg>
  );
}

function BoogIcoon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
      <path d="M2 17h20M3 17a9 9 0 0 1 18 0M12 17l5-6" />
    </svg>
  );
}

function TB({ children, active, label, onClick }: { children: React.ReactNode; active?: boolean; label: string; onClick: () => void }) {
  return (
    <Button variant="ghost" aria-label={label} title={label} onClick={onClick}
      className={cn("flex h-11 w-11 items-center justify-center rounded-lg transition", active ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
      {children}
    </Button>
  );
}

function ShapePicker({ tool, setTool }: { tool: DrawTool; setTool: (t: DrawTool) => void }) {
  const [open, setOpen] = useState(false);
  const cur = SHAPES.find((x) => x.id === tool);
  return (
    <div className="relative">
      <Button variant="ghost" aria-label="Vormen" title="Vormen (2D en 3D)" onClick={() => setOpen((o) => !o)}
        className={cn("flex h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold transition", cur ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
        <span className="text-lg leading-none">{cur?.icon ?? "◇"}</span>Vormen
      </Button>
      {open && (
        <div className="absolute bottom-14 left-0 z-10 w-64 rounded-xl border bg-card p-2 shadow-[var(--sb-shadow)]">
          {(["2D", "3D"] as const).map((g) => (
            <div key={g} className="mb-1">
              <p className="px-1 text-xs font-bold text-muted-foreground">{g}</p>
              <div className="grid grid-cols-3 gap-1">
                {SHAPES.filter((x) => x.groep === g).map((x) => (
                  <Button variant="ghost" key={x.id} onClick={() => { setTool(x.id as ShapeTool); setOpen(false); }}
                    className={cn("flex flex-col items-center rounded-lg p-1 text-xs", tool === x.id ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                    <span className="text-xl leading-none">{x.icon}</span>{x.naam}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
