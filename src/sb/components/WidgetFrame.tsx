import { memo, useCallback, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Lock, LockOpen, Maximize2, Minimize2, Settings2, X } from "lucide-react";
import type { Widget } from "../types";
import { REGISTRY } from "../registry";
import { boardSize, useBoard } from "../store";
import { TITLE_H, clampWidget } from "../geometry";
import { cn } from "@/lib/utils";

type Dir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
const HANDLE = 16;

function WidgetFrameInner({ widget }: { widget: Widget }) {
  const def = REGISTRY[widget.type];
  const bordstijl = useBoard((s) => s.settings.bordstijl);
  const arranging = useBoard((s) => s.arranging);
  const { updateWidget, updateData, removeWidget, bringToFront } = useBoard.getState();
  const [gear, setGear] = useState(false);
  const drag = useRef<{ px: number; py: number; w: Widget } | null>(null);

  const update = useCallback((patch: Record<string, unknown>) => updateData(widget.id, patch), [updateData, widget.id]);
  if (!def) return null;

  const commit = (next: Widget) => {
    const b = boardSize();
    const c = clampWidget(next, b.w, b.h, b.mobile);
    updateWidget(widget.id, { x: c.x, y: c.y, w: c.w, h: c.h, scale: c.scale });
  };

  const onTitleDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button") || widget.locked) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, w: widget };
  };
  const onTitleMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    commit({ ...d.w, x: d.w.x + e.clientX - d.px, y: d.w.y + e.clientY - d.py });
  };
  const end = () => (drag.current = null);

  const startResize = (dir: Dir) => (e: React.PointerEvent) => {
    if (widget.locked) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, w: widget };
    (e.currentTarget as HTMLElement).dataset["dir"] = dir;
  };
  const onResizeMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const dir = (e.currentTarget as HTMLElement).dataset["dir"] as Dir | undefined;
    if (!d || !dir) return;
    const o = d.w;
    const dx = e.clientX - d.px, dy = e.clientY - d.py;
    if (dir.length === 2) {
      // Hoek: proportioneel schalen
      const sx = dir.includes("e") ? dx : -dx;
      const sy = dir.includes("s") ? dy : -dy;
      const vw = o.w * o.scale, vh = (o.collapsed ? TITLE_H : o.h) * o.scale;
      const f = Math.max((vw + sx) / vw, (vh + sy) / vh);
      const scale = Math.min(2, Math.max(0.5, o.scale * f));
      const nvw = o.w * scale, nvh = (o.collapsed ? TITLE_H : o.h) * scale;
      commit({ ...o, scale, x: dir.includes("w") ? o.x + vw - nvw : o.x, y: dir.includes("n") ? o.y + vh - nvh : o.y });
    } else {
      let { x, y, w, h } = o;
      if (dir === "e") w = Math.max(def.min.w, o.w + dx / o.scale);
      if (dir === "s") h = Math.max(def.min.h, o.h + dy / o.scale);
      if (dir === "w") { w = Math.max(def.min.w, o.w - dx / o.scale); x = o.x + (o.w - w) * o.scale; }
      if (dir === "n") { h = Math.max(def.min.h, o.h - dy / o.scale); y = o.y + (o.h - h) * o.scale; }
      commit({ ...o, x, y, w, h });
    }
  };

  const setSize = (f: number) => commit({ ...widget, w: Math.max(def.min.w, def.size.w * f), h: Math.max(def.min.h, def.size.h * f), scale: 1 });

  const maxed = widget.data?.__max as { x: number; y: number; w: number; h: number; scale: number } | undefined;
  const toggleMax = () => {
    if (maxed) {
      updateWidget(widget.id, { ...maxed, collapsed: false });
      updateData(widget.id, { __max: undefined });
    } else {
      const b = boardSize();
      updateData(widget.id, { __max: { x: widget.x, y: widget.y, w: widget.w, h: widget.h, scale: widget.scale } });
      updateWidget(widget.id, { x: 12, y: 12, w: Math.max(def.min.w, b.w - 24), h: Math.max(def.min.h, b.h - 24), scale: 1, collapsed: false });
      bringToFront(widget.id);
    }
  };

  const Body = def.component;
  const Settings = def.settings;
  const Icon = def.icoon;
  const tint = bordstijl === "kleur";

  return (
    <div
      className={cn(
        "sb-widget absolute flex flex-col rounded-xl shadow-[var(--sb-shadow)]",
        bordstijl === "glas" ? "bg-card/60 backdrop-blur-xl border border-card/60" : "bg-card border border-border",
        tint && "border-2",
        arranging && "transition-all duration-200 ease-out",
      )}
      style={{
        left: widget.x, top: widget.y, width: widget.w, height: widget.collapsed ? TITLE_H : widget.h,
        transform: `scale(${widget.scale})`, transformOrigin: "0 0",
        zIndex: widget.locked ? 100000 + widget.z : widget.z,
        borderColor: tint ? def.kleur : undefined,
        containerType: "inline-size",
      }}
      onPointerDownCapture={() => bringToFront(widget.id)}
    >
      <div
        className={cn("flex shrink-0 items-center gap-2 rounded-t-xl px-3", !widget.locked && "cursor-grab active:cursor-grabbing", widget.collapsed && "rounded-b-xl")}
        style={{ height: TITLE_H, touchAction: "none", background: tint ? `${def.kleur}1f` : undefined }}
        onPointerDown={onTitleDown} onPointerMove={onTitleMove} onPointerUp={end} onPointerCancel={end}
        onDoubleClick={(e) => { if (!(e.target as HTMLElement).closest("button")) updateWidget(widget.id, { collapsed: !widget.collapsed }); }}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: `${def.kleur}22`, color: def.kleur }}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="truncate text-sm font-semibold text-card-foreground">{def.naam}</span>
        <div className="ml-auto flex items-center gap-0.5">
          <IconBtn label={widget.collapsed ? "Uitklappen" : "Inklappen"} onClick={() => commit({ ...widget, collapsed: !widget.collapsed })}>
            {widget.collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </IconBtn>
          <IconBtn label={maxed ? "Verkleinen" : "Schermvullend"} disabled={widget.locked} onClick={toggleMax}>
            {maxed ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </IconBtn>
          <IconBtn label={widget.locked ? "Ontgrendelen" : "Vastzetten"} active={widget.locked} onClick={() => updateWidget(widget.id, { locked: !widget.locked })}>
            {widget.locked ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
          </IconBtn>
          <IconBtn label="Instellingen" onClick={() => setGear((g) => !g)} pressed={gear}><Settings2 className="h-4 w-4" /></IconBtn>
          <IconBtn label="Sluiten" disabled={widget.locked} onClick={() => removeWidget(widget.id)}><X className="h-4 w-4" /></IconBtn>
        </div>
      </div>

      {!widget.collapsed && (
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-b-xl text-card-foreground" style={{ containerType: "size" }}>
          <Body widget={widget} data={widget.data} update={update} />
          {gear && (
            <div className="absolute inset-x-2 top-2 z-30 space-y-3 rounded-lg border bg-popover p-3 text-popover-foreground shadow-xl">
              <div className="flex items-center gap-2">
                <span className="w-16 text-xs font-semibold text-muted-foreground">Formaat</span>
                {([["S", 0.75], ["M", 1], ["L", 1.4]] as const).map(([l, f]) => (
                  <button key={l} onClick={() => setSize(f)} className="h-8 w-8 rounded-md bg-muted text-sm font-bold hover:bg-primary hover:text-primary-foreground">{l}</button>
                ))}
              </div>
              <label className="flex items-center gap-2">
                <span className="w-16 text-xs font-semibold text-muted-foreground">Schaal</span>
                <input type="range" min={50} max={200} step={5} value={Math.round(widget.scale * 100)} onChange={(e) => commit({ ...widget, scale: Number(e.target.value) / 100 })} className="flex-1 accent-[var(--primary)]" />
                <span className="w-10 text-right text-xs tabular-nums">{Math.round(widget.scale * 100)}%</span>
              </label>
              {Settings && <div className="border-t pt-3"><Settings widget={widget} data={widget.data} update={update} /></div>}
              <button onClick={() => setGear(false)} className="w-full rounded-md bg-primary py-1.5 text-sm font-semibold text-primary-foreground">Klaar</button>
            </div>
          )}
        </div>
      )}

      {!widget.locked && (
        <>
          {!widget.collapsed && (["n", "s"] as const).map((d) => (
            <div key={d} className="absolute left-4 right-4 cursor-ns-resize touch-none" style={{ height: HANDLE, [d === "n" ? "top" : "bottom"]: -HANDLE / 2 }} onPointerDown={startResize(d)} onPointerMove={onResizeMove} onPointerUp={end} />
          ))}
          {(["e", "w"] as const).map((d) => (
            <div key={d} className="absolute top-4 bottom-4 cursor-ew-resize touch-none" style={{ width: HANDLE, [d === "e" ? "right" : "left"]: -HANDLE / 2 }} onPointerDown={startResize(d)} onPointerMove={onResizeMove} onPointerUp={end} />
          ))}
          {(["ne", "nw", "se", "sw"] as const).map((d) => (
            <div key={d} className={cn("absolute touch-none", d === "ne" || d === "sw" ? "cursor-nesw-resize" : "cursor-nwse-resize")}
              style={{ width: HANDLE + 4, height: HANDLE + 4, [d.includes("n") ? "top" : "bottom"]: -10, [d.includes("e") ? "right" : "left"]: -10 }}
              onPointerDown={startResize(d)} onPointerMove={onResizeMove} onPointerUp={end} />
          ))}
        </>
      )}
    </div>
  );
}

function IconBtn({ children, label, onClick, active, disabled, pressed }: { children: React.ReactNode; label: string; onClick: () => void; active?: boolean; disabled?: boolean; pressed?: boolean }) {
  return (
    <button aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className={cn("flex h-8 w-8 items-center justify-center rounded-md transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-30",
        active ? "text-accent" : "text-muted-foreground", pressed && "bg-muted")}>
      {children}
    </button>
  );
}

export const WidgetFrame = memo(WidgetFrameInner);
