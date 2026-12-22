import { uiZoom, viewH, viewW } from "../uiscale";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, X, Maximize, Minimize, Lock, Settings2, Check } from "lucide-react";
import { InstellenContext } from "../instellen";
import { toast } from "sonner";
import type { Rect, Widget } from "../types";
import { REGISTRY } from "../registry";
import { boardSize, useBoard } from "../store";
import { DOCK_RESERVE, HEADER_H, TITLE_H, clampWidget, snapZone, resizeLinked } from "../geometry";
import { useKrimp } from "../passend";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type Dir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
const HANDLE = 16;

/** ⋯-menu: via portal, vast gepositioneerd boven alle widgets, sluit bij tik ernaast of Escape. */
function MoreMenu({ anchor, onClose, children }: { anchor: HTMLElement; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node) && !anchor.contains(e.target as Node)) onClose(); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [anchor, onClose]);
  const r = anchor.getBoundingClientRect();
  const z = uiZoom();
  const top = Math.min((r.bottom + 4) / z, viewH() - 240);
  const right = Math.max(8, viewW() - r.right / z);
  return createPortal(
    <div ref={ref} role="menu" style={{ top: Math.max(8, top), right }} className="fixed z-[1000100] flex min-w-48 flex-col rounded-xl border bg-popover p-1 text-base text-popover-foreground shadow-2xl">{children}</div>,
    document.body,
  );
}

function WidgetFrameInner({ widget, mobileView = false, mobileActive = true, mobileTabs = false }: { widget: Widget; mobileView?: boolean; mobileActive?: boolean; mobileTabs?: boolean }) {
  const def = REGISTRY[widget.type];
  const bordstijl = useBoard((s) => s.settings.bordstijl);
  const arranging = useBoard((s) => s.arranging);
  const { updateWidget, updateGeometry, updateData, removeWidget, restoreWidget, bringToFront } = useBoard.getState();
  const [gear, setGear] = useState(false);
  const [more, setMore] = useState(false);
  const [actief, setActief] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!actief) return;
    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (!root.current?.contains(t) && !t.closest?.("[role=menu]")) { setActief(false); if (!REGISTRY[widget.type]?.bewerkbaar) setGear(false); }
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [actief, widget.type]);
  const moreBtn = useRef<HTMLButtonElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<"" | "groot" | "vol">("");
  const maxed = mode !== "";
  const fullscreenButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = document.createElement("div");
    slot.current?.appendChild(element);
    setHost(element);
    return () => element.remove();
  }, []);
  useEffect(() => {
    if (!host) return;
    if (mode !== "vol") { slot.current?.appendChild(host); if (!maxed) return; }
    else document.body.appendChild(host);

    const board = document.querySelector<HTMLElement>(".sb-root");
    const previous = board?.inert ?? false;
    if (board && mode === "vol") board.inert = true;
    fullscreenButton.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); setMode(""); } };
    window.addEventListener("keydown", key);
    return () => { if (board) board.inert = previous; window.removeEventListener("keydown", key); };
  }, [host, maxed, mode]);
  const [snap, setSnap] = useState<Rect | null>(null);
  const drag = useRef<{ px: number; py: number; w: Widget; widgets?: Widget[] } | null>(null);

  const update = useCallback((patch: Record<string, unknown>) => updateData(widget.id, patch), [updateData, widget.id]);
  const closeMore = useCallback(() => setMore(false), []);
  const instellen = useMemo(() => ({ open: gear, set: setGear, groot: maxed ? undefined : () => setMode("groot") }), [gear, maxed]);
  const wacht = useRef<{ px: number; py: number; id: number } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // touch: tijdens (mogelijk) slepen niet laten scrollen, anders breekt de browser het gebaar af
    const body = bodyRef.current;
    if (!body) return;
    const tm = (ev: TouchEvent) => { if (wacht.current || drag.current) ev.preventDefault(); };
    body.addEventListener("touchmove", tm, { passive: false });
    return () => body.removeEventListener("touchmove", tm);
  });
  useKrimp(bodyRef, !!def?.krimpt && !gear, `${host ? 1 : 0}${widget.collapsed ? 1 : 0}${mode}`);
  if (!def) return null;
  const heeftInstellingen = !!def.settings || !!def.bewerkbaar;
  /** Zonder venster (standaard voor bv. de klok, of via ⋯ gekozen): geen kaart, balk zweeft erboven. */
  const kaalKeuze = typeof widget.data?.kaal === "boolean" ? widget.data.kaal : !!def.zonderVenster;
  const kaal = kaalKeuze && !maxed && !widget.collapsed && !mobileView;
  /** Waar de zwevende balk komt: erboven, anders eronder, anders (widget vult het bord) binnen bovenin. */
  const kopPlek = widget.y >= TITLE_H + 12 ? "boven" : widget.y + widget.h + TITLE_H + 12 <= boardSize().h - DOCK_RESERVE ? "onder" : "binnen";
  const toggleGear = () => { setMore(false); if (!gear && widget.collapsed) commit({ ...widget, collapsed: false }); setGear(!gear); };

  const commit = (next: Widget) => {
    const b = boardSize();
    const c = clampWidget(next, b.w, b.h, b.mobile);
    updateWidget(widget.id, { x: c.x, y: c.y, w: c.w, h: c.h, scale: 1, collapsed: next.collapsed });
  };

  const onTitleDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button") || widget.locked || maxed || mobileView) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, w: widget };
  };
  /* Overal slepen: een widget pak je ook in het vlak vast, behalve op iets dat je bedient
     (knoppen, invoer, kaarten en tekenvlakken met eigen gebaren) of in een vlak dat zelf scrolt.
     Pas na 8 px bewegen wordt het slepen; een tik blijft gewoon een tik. */
  const magSlepen = (t: HTMLElement) => {
    const body = bodyRef.current;
    if (!body || widget.locked || maxed || mobileView || gear) return false;
    if (t.closest('button,a,input,textarea,select,label,option,iframe,canvas,[contenteditable],[role=button],[role=slider],[role=tab],[role=checkbox],[role=radio],[role=switch],[role=textbox],[data-geen-slepen]')) return false;
    for (let el: HTMLElement | null = t; el && el !== body.parentElement; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (cs.touchAction === "none" || cs.userSelect === "text") return false;
      if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(cs.overflowY)) return false;
    }
    return true;
  };
  const onBodyDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || !magSlepen(e.target as HTMLElement)) return;
    wacht.current = { px: e.clientX, py: e.clientY, id: e.pointerId };
  };
  const onBodyMove = (e: React.PointerEvent) => {
    const w = wacht.current;
    if (w && w.id === e.pointerId && Math.hypot(e.clientX - w.px, e.clientY - w.py) > 8) {
      wacht.current = null;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { px: w.px, py: w.py, w: widget };
      window.getSelection()?.removeAllRanges();
    }
    if (drag.current && !drag.current.widgets) onTitleMove(e);
  };
  const onBodyEnd = () => { wacht.current = null; if (drag.current && !drag.current.widgets) end(); };
  const onTitleMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const k = uiZoom();
    commit({ ...d.w, x: d.w.x + (e.clientX - d.px) / k, y: d.w.y + (e.clientY - d.py) / k });
    const b = boardSize();
    const z = snapZone(e.clientX / k, e.clientY / k - HEADER_H, b.w, b.h);
    setSnap((s) => (s?.x === z?.x && s?.y === z?.y && s?.h === z?.h ? s : z));
  };
  const end = () => {
    if (drag.current && snap) commit({ ...drag.current.w, x: Math.round(snap.x), y: Math.round(snap.y), w: Math.round(snap.w), h: Math.round(snap.h), scale: 1, collapsed: false });
    drag.current = null; setSnap(null);
  };

  const startResize = (dir: Dir) => (e: React.PointerEvent) => {
    if (widget.locked) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const state = useBoard.getState();
    const widgets = state.tabs.find(t => t.id === state.activeTabId)?.widgets ?? [];
    drag.current = { px: e.clientX, py: e.clientY, w: widget, widgets };
    (e.currentTarget as HTMLElement).dataset["dir"] = dir;
  };
  // Hoeken en randen veranderen alleen breedte en hoogte (geen schaal), zodat knoppen altijd ≥44px blijven.
  const onResizeMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const dir = (e.currentTarget as HTMLElement).dataset["dir"] as Dir | undefined;
    if (!d || !dir) return;
    const k = uiZoom(), dx = (e.clientX - d.px) / k, dy = (e.clientY - d.py) / k;
    const b = boardSize();
    updateGeometry(resizeLinked(d.widgets ?? [d.w], widget.id, dir, dx, dy, b.w, b.h, type => REGISTRY[type]?.min ?? { w: 160, h: 160 }));
  };

  const toggleMax = () => { setMore(false); setMode(value => value ? "" : "groot"); };

  const close = () => {
    if (widget.locked) { toast("Eerst ontgrendelen", { description: "Dit widget is vastgezet. Tik op het slotje in de titelbalk.", duration: 2500 }); return; }
    const kopie = widget;
    removeWidget(widget.id);
    toast("Widget gesloten", { duration: 5000, action: { label: "Ongedaan maken", onClick: () => restoreWidget(kopie) } });
  };

  const Body = def.component;
  const Settings = def.settings;
  const Icon = def.icoon;
  const tint = bordstijl === "kleur";
  const item = (label: string, fn: () => void, disabled = false) => (
    <Button role="menuitem" variant="ghost" disabled={disabled} className="h-11 justify-start px-3 text-base font-medium text-foreground" onClick={() => { fn(); setMore(false); }}>{label}</Button>
  );

  const frame = (
    <div
      className={cn(
        "sb-widget flex flex-col shadow-[var(--sb-shadow)]", maxed ? "fixed inset-0 rounded-none" : "absolute rounded-2xl",
        bordstijl === "glas" ? "bg-card/60 backdrop-blur-xl border border-card/60" : "bg-card border border-border",
        tint && "border-2",
        arranging && "transition-all duration-200 ease-out",
        kaal && "sb-kaal",
      )}
      data-sb-mobile-widget={mobileView && !maxed ? "" : undefined}
      data-sb-mobile-hidden={mobileView && !mobileActive && !maxed ? "" : undefined}
      data-sb-mobile-tabs={mobileTabs ? "" : undefined}
      data-sb-groot={mode === "groot" ? "" : undefined}
      data-sb-kop={kaal ? kopPlek : undefined}
      style={{
        left: maxed ? 0 : widget.x, top: mode === "groot" ? HEADER_H : maxed ? 0 : widget.y, width: maxed ? "calc(100vw/var(--sb-zoom,1))" : widget.w, height: mode === "groot" ? `calc((100dvh/var(--sb-zoom,1)) - ${HEADER_H}px)` : maxed ? "calc(100dvh/var(--sb-zoom,1))" : widget.collapsed ? TITLE_H : widget.h,
        zIndex: mode === "vol" ? 1000000 : maxed ? 55 : widget.z,
        borderColor: tint ? def.kleur : undefined,
        containerType: "inline-size",
      }}
      data-wid={widget.id}
      data-sb-actief={actief || maxed || more || gear || widget.collapsed ? "" : undefined}
      ref={root}
      onPointerDownCapture={() => { bringToFront(widget.id); setActief(true); }}
    >
      <div
        className={cn("sb-widget-head flex shrink-0 items-center gap-2 pl-3 pr-1", widget.collapsed ? "rounded-2xl" : "sb-widget-pil rounded-t-2xl", !widget.locked && "cursor-grab active:cursor-grabbing")}
        style={{ height: TITLE_H, touchAction: "none", background: tint && widget.collapsed ? `${def.kleur}1f` : undefined }}
        onPointerDown={onTitleDown} onPointerMove={onTitleMove} onPointerUp={end} onPointerCancel={end}
        onDoubleClick={(e) => { if (!(e.target as HTMLElement).closest("button")) toggleMax(); }}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: `${def.kleur}22`, color: def.kleur }}>
          <Icon className="h-4 w-4" />
        </span>
        <span title={def.naam} className="sb-widget-title min-w-0 flex-1 truncate text-sm font-semibold text-card-foreground">{widget.type === "timer" ? (widget.data["modus"] === "stopwatch" ? "Stopwatch" : "Timer") : def.naam}</span>
        {widget.locked && (
          <Button variant="ghost" size="icon" aria-label="Ontgrendelen" title="Vastgezet. Tik om te ontgrendelen"
            className="h-9 w-9 shrink-0 text-primary" onClick={() => updateWidget(widget.id, { locked: false })}><Lock className="h-4 w-4" /></Button>
        )}
        <div className="sb-head-actions flex shrink-0 items-center">
          {heeftInstellingen && (
            <Button variant="ghost" size="icon" aria-label="Instellingen" title="Instellingen" aria-pressed={gear}
              className={cn("h-11 w-11", gear ? "bg-primary/10 text-primary" : "text-muted-foreground")} onClick={toggleGear}><Settings2 className="h-5 w-5" /></Button>
          )}
          <Button ref={fullscreenButton} variant="ghost" aria-label={maxed ? "Verkleinen" : "Groot venster"} title={maxed ? "Verkleinen" : "Groot venster"} className="h-11 gap-2 px-3 text-muted-foreground" onClick={toggleMax}>{maxed ? <><Minimize className="h-5 w-5" /><span className="text-sm">Verkleinen</span></> : <Maximize className="h-5 w-5" />}</Button>
          <Button ref={moreBtn} variant="ghost" size="icon" aria-label="Meer widgetopties" aria-haspopup="menu" aria-expanded={more} title="Meer opties"
            className={cn("h-11 w-11 text-muted-foreground hover:bg-muted", more && "bg-muted")} onClick={() => setMore((m) => !m)}><MoreHorizontal className="h-5 w-5" /></Button>
          <Button variant="ghost" size="icon" aria-label="Sluiten" title={widget.locked ? "Eerst ontgrendelen" : "Sluiten"}
            className={cn("h-11 w-11 text-muted-foreground hover:bg-muted", widget.locked && "opacity-50")} onClick={close}><X className="h-5 w-5" /></Button>
        </div>
        {more && moreBtn.current && (
          <MoreMenu anchor={moreBtn.current} onClose={closeMore}>
            {item(mode === "vol" ? "Groot venster" : "Volledig scherm", () => setMode(mode === "vol" ? "groot" : "vol"))}
            {!maxed && item(widget.collapsed ? "Uitklappen" : "Inklappen", () => commit({ ...widget, collapsed: !widget.collapsed }))}
                        {!widget.collapsed && item(kaalKeuze ? "Venster tonen" : "Zonder venster", () => update({ kaal: !kaalKeuze }))}
            {heeftInstellingen && item("Instellingen", toggleGear)}
            {item(widget.locked ? "Ontgrendelen" : "Vastzetten", () => updateWidget(widget.id, { locked: !widget.locked }))}
          </MoreMenu>
        )}
      </div>

      {(!widget.collapsed || maxed || mobileView) && (
        <div ref={bodyRef} className="sb-widget-body relative min-h-0 flex-1 overflow-auto rounded-xl text-card-foreground" style={{ containerType: "size", paddingBottom: maxed ? DOCK_RESERVE : undefined }}
          onPointerDown={onBodyDown} onPointerMove={onBodyMove} onPointerUp={onBodyEnd} onPointerCancel={onBodyEnd}>
          <InstellenContext.Provider value={instellen}>
            <Body widget={widget} data={widget.data} update={update} />
          </InstellenContext.Provider>
          {gear && Settings && (
            <div role="dialog" aria-label={`Instellingen ${def.naam}`} className="sb-instellingen absolute inset-0 z-30 flex flex-col bg-card text-card-foreground">
              <div className="min-h-0 flex-1 space-y-4 overflow-auto p-4"><Settings widget={widget} data={widget.data} update={update} /></div>
              <div className="flex shrink-0 justify-end border-t p-2"><Button onClick={() => setGear(false)} className="h-11"><Check />Klaar</Button></div>
            </div>
          )}
        </div>
      )}

      {!widget.locked && !maxed && !mobileView && (
        <>
          {(!widget.collapsed || maxed || mobileView) && (["n", "s"] as const).map((d) => (
            <div key={d} aria-label={d === "n" ? "Bovenrand schalen" : "Onderrand schalen"} className="absolute left-4 right-4 cursor-ns-resize touch-none" style={{ height: HANDLE, [d === "n" ? "top" : "bottom"]: -HANDLE / 2 }} onPointerDown={startResize(d)} onPointerMove={onResizeMove} onPointerUp={end} onPointerCancel={end} />
          ))}
          {(["e", "w"] as const).map((d) => (
            <div key={d} aria-label={d === "e" ? "Rechterrand schalen" : "Linkerrand schalen"} className="absolute top-4 bottom-4 cursor-ew-resize touch-none" style={{ width: HANDLE, [d === "e" ? "right" : "left"]: -HANDLE / 2 }} onPointerDown={startResize(d)} onPointerMove={onResizeMove} onPointerUp={end} onPointerCancel={end} />
          ))}
          {(["ne", "nw", "se", "sw"] as const).map((d) => (
            <div key={d} className={cn("absolute touch-none", d === "ne" || d === "sw" ? "cursor-nesw-resize" : "cursor-nwse-resize")}
              style={{ width: HANDLE + 8, height: HANDLE + 8, [d.includes("n") ? "top" : "bottom"]: -12, [d.includes("e") ? "right" : "left"]: -12 }}
              onPointerDown={startResize(d)} onPointerMove={onResizeMove} onPointerUp={end}>
              {kaal && d === "se" && <span aria-hidden className="sb-kaal-greep" />}
            </div>
          ))}
        </>
      )}
    </div>
  );
  return <div ref={slot}>{host && createPortal(frame, host)}{snap && <div aria-hidden className="pointer-events-none absolute rounded-xl border-2 border-primary bg-primary/15 backdrop-blur-[2px] transition-all duration-150" style={{ left: snap.x, top: snap.y, width: snap.w, height: snap.h, zIndex: widget.z - 1 }} />}</div>;
}

export const WidgetFrame = memo(WidgetFrameInner);
