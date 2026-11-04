import { memo, useCallback, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Lock, LockOpen, Maximize2, Minimize2, Settings2, MoreHorizontal, X } from "lucide-react";
import type { Widget } from "../types";
import { REGISTRY } from "../registry";
import { boardSize, useBoard } from "../store";
import { TITLE_H, clampWidget } from "../geometry";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type Dir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
const HANDLE = 16;

function WidgetFrameInner({ widget }: { widget: Widget }) {
  const def = REGISTRY[widget.type];
  const bordstijl = useBoard((s) => s.settings.bordstijl);
  const arranging = useBoard((s) => s.arranging);
  const { updateWidget, updateData, removeWidget, bringToFront } = useBoard.getState();
  const [gear, setGear] = useState(false);
  const [more, setMore] = useState(false);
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

  const maxed = widget.data?.__max as { x: number; y: number; w: number; h: number; scale: number } | undefined;
  const toggleMax = () => {
    if (maxed) {
      updateWidget(widget.id, { ...maxed, collapsed: false });
      updateData(widget.id, { __max: undefined });
    } else {
      const b = boardSize();
      updateData(widget.id, { __max: { x: widget.x, y: widget.y, w: widget.w, h: widget.h, scale: widget.scale } });
      updateWidget(widget.id, { x: 12, y: 12, w: Math.max(120, b.w - 24), h: Math.max(300, b.h - 24), scale: 1, collapsed: false });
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
      data-wid={widget.id}
      onPointerDownCapture={() => bringToFront(widget.id)}
    >
      <div
        className={cn("sb-widget-head flex shrink-0 items-center gap-2 rounded-t-xl px-3", !widget.locked && "cursor-grab active:cursor-grabbing", widget.collapsed && "rounded-b-xl")}
        style={{ height: TITLE_H, touchAction: "none", background: tint ? `${def.kleur}1f` : undefined }}
        onPointerDown={onTitleDown} onPointerMove={onTitleMove} onPointerUp={end} onPointerCancel={end}
        onDoubleClick={(e) => { if (!(e.target as HTMLElement).closest("button")) updateWidget(widget.id, { collapsed: !widget.collapsed }); }}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: `${def.kleur}22`, color: def.kleur }}>
          <Icon className="h-4 w-4" />
        </span>
        <span title={def.naam} className="sb-widget-title min-w-0 text-sm font-semibold text-card-foreground">{def.naam}</span>
        <div className="sb-widget-actions ml-auto flex shrink-0 items-center gap-0.5">
          <IconBtn label={widget.collapsed ? "Uitklappen" : "Inklappen"} onClick={() => commit({ ...widget, collapsed: !widget.collapsed })}>
            {widget.collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </IconBtn>
          <IconBtn label={maxed ? "Verkleinen" : "Schermvullend"} disabled={widget.locked} onClick={toggleMax} className="text-foreground hover:bg-muted">
            {maxed ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </IconBtn>
          <IconBtn label={widget.locked ? "Ontgrendelen" : "Vastzetten"} active={widget.locked} onClick={() => updateWidget(widget.id, { locked: !widget.locked })}>
            {widget.locked ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
          </IconBtn>
          <IconBtn label="Instellingen" onClick={() => setGear((g) => !g)} pressed={gear}><Settings2 className="h-4 w-4" /></IconBtn>
          <IconBtn label="Sluiten" disabled={widget.locked} onClick={() => removeWidget(widget.id)}><X className="h-4 w-4" /></IconBtn>
        </div>
        <div className="sb-widget-more relative ml-auto"><IconBtn label="Meer widgetopties" onClick={()=>setMore(!more)}><MoreHorizontal/></IconBtn>{more&&<div className="absolute right-0 top-full z-40 flex flex-col rounded-lg border bg-popover p-1 shadow-xl"><Button variant="ghost" onClick={()=>{commit({...widget,collapsed:!widget.collapsed});setMore(false)}}>{widget.collapsed?"Uitklappen":"Inklappen"}</Button><Button variant="ghost" disabled={widget.locked} onClick={()=>{toggleMax();setMore(false)}}>{maxed?"Verkleinen":"Schermvullend"}</Button><Button variant="ghost" onClick={()=>{updateWidget(widget.id,{locked:!widget.locked});setMore(false)}}>{widget.locked?"Ontgrendelen":"Vastzetten"}</Button><Button variant="ghost" onClick={()=>{setGear(!gear);setMore(false)}}>Instellingen</Button><Button variant="ghost" disabled={widget.locked} onClick={()=>removeWidget(widget.id)}>Sluiten</Button></div>}</div>
      </div>

      {!widget.collapsed && (
        <div className="sb-widget-body relative min-h-0 flex-1 overflow-auto rounded-b-xl text-card-foreground" style={{ containerType: "size" }}>
          <Body widget={widget} data={widget.data} update={update} />
          {gear && (
            <div className="absolute inset-x-2 top-2 z-30 space-y-3 rounded-lg border bg-popover p-3 text-popover-foreground shadow-xl">
              {Settings && <Settings widget={widget} data={widget.data} update={update} />}
              <Button onClick={() => setGear(false)} className="w-full">Klaar</Button>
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

function IconBtn({ children, label, onClick, active, disabled, pressed, className }: { children: React.ReactNode; label: string; onClick: () => void; active?: boolean; disabled?: boolean; pressed?: boolean; className?: string }) {
  return (
    <Button variant="ghost" size="icon" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className={cn("flex h-11 w-11 items-center justify-center rounded-md transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-30",
        active ? "text-accent" : "text-muted-foreground", pressed && "bg-muted", className)}>
      {children}
    </Button>
  );
}

export const WidgetFrame = memo(WidgetFrameInner);
