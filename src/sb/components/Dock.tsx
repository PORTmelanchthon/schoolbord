import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, LayoutGrid, WandSparkles, PenTool, Plus, Search, GripVertical, X } from "lucide-react";
import { useActiveTab, useBoard } from "../store";
import { HEADER_H, MOBILE_BP } from "../geometry";
import { uiZoom, viewH, viewW } from "../uiscale";
import { CATEGORIEEN, WIDGET_LIST, type Categorie } from "../registry";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useFloatingPosition } from "./useFloatingPosition";

export function Dock() {
  const tab = useActiveTab();
  const drawing = useBoard((s) => s.drawing);
  const collapsed = useBoard((s) => s.dockCollapsed);
  const { setUI, addWidget, arrangeAll } = useBoard.getState();
  const [menu, setMenu] = useState(false);
  const [cat, setCat] = useState<Categorie | "alles">("alles");
  const [zoek, setZoek] = useState("");
  const floating = useFloatingPosition();
  const tekenPos = useFloatingPosition();
  const [snel, setSnel] = useState(false);
  const menuPlek = useBoard((s) => s.settings.menuPlek ?? "zwevend");
  const [smal, setSmal] = useState(false);
  useEffect(() => { const r = () => setSmal(viewW() < MOBILE_BP); r(); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, []);
  const opzij = !smal && (menuPlek === "links" || menuPlek === "rechts") ? menuPlek : null;
  const zweef = !smal && menuPlek === "zwevend";
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menu) return;
    const down = (e: PointerEvent) => { if (!menuRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setMenu(false); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [menu]);

  const counts = tab.widgets.reduce<Record<string, number>>((a, w) => ((a[w.type] = (a[w.type] ?? 0) + 1), a), {});
  const add = (type: string) => {
    const d = WIDGET_LIST.find((x) => x.type === type);
    if (!d) return;
    addWidget(type, d.size, d.defaults());
    setMenu(false);
    const nieuw = useBoard.getState().tabs.find((t) => t.id === useBoard.getState().activeTabId)?.widgets.at(-1);
    if (nieuw) requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-wid="${nieuw.id}"]`);
      el?.classList.add("sb-nieuw");
      setTimeout(() => el?.classList.remove("sb-nieuw"), 1600);
    });
  };

  const tekenbalk = (
    /* Tekenbalk: los en verschuifbaar met de greep, zodat hij niet over je werk blijft liggen. */
    <div ref={tekenPos.ref} className={cn("sb-dock-teken fixed bottom-3 left-1/2 z-[60] flex -translate-x-1/2 items-stretch rounded-2xl border bg-card/95 shadow-[var(--sb-shadow)] backdrop-blur-xl", !drawing && "hidden")}
      style={{ width: "min(720px, calc((100vw/var(--sb-zoom,1)) - 24px))", ...tekenPos.style }}>
      <Button variant="ghost" aria-label="Tekenbalk verplaatsen" title="Tekenbalk verplaatsen" className="h-auto w-9 shrink-0 touch-none cursor-grab rounded-l-2xl rounded-r-none px-0 text-muted-foreground" {...tekenPos.handle}><GripVertical className="h-5 w-5" /></Button>
      <div id="sb-draw-tools" className="min-w-0 flex-1" />
    </div>
  );

  const picker = menu && createPortal(
        <WidgetPicker menuRef={menuRef} onClose={() => setMenu(false)}>{pickerInhoud()}</WidgetPicker>, document.body);

  if (zweef) {
    return (
      <>
        <Menuknop open={snel} setOpen={setSnel} drawing={drawing} aantal={tab.widgets.length}
          items={[
            { label: "Widgets", icon: LayoutGrid, active: menu, onClick: () => { setSnel(false); setMenu((m) => !m); } },
            { label: "Tekenen", icon: PenTool, active: drawing, onClick: () => { setSnel(false); setUI({ drawing: !drawing }); } },
            { label: "Rangschikken", icon: WandSparkles, onClick: () => { setSnel(false); arrangeAll(); } },
          ]} knopRef={btnRef} />
        {tekenbalk}
        {picker}
      </>
    );
  }

  if (collapsed && opzij) {
    // ingeklapt aan de zijkant: het lipje blijft aan dezelfde rand
    const Uit = opzij === "links" ? ChevronRight : ChevronLeft;
    return (
      <Button onClick={() => setUI({ dockCollapsed: false })} aria-label="Menubalk tonen" title="Menubalk tonen"
        className={cn("fixed z-[60] h-16 w-7 border bg-card/90 p-0 text-foreground shadow-lg backdrop-blur hover:bg-card", opzij === "links" ? "left-0 rounded-r-xl border-l-0" : "right-0 rounded-l-xl border-r-0")}
        style={{ top: HEADER_H + 4 }}>
        <Uit className="h-5 w-5" />
      </Button>
    );
  }

  if (collapsed) {
    return (
      <Button onClick={() => { floating.reset(); setUI({ dockCollapsed: false }); }} aria-label="Dock tonen"
        className="fixed bottom-0 left-1/2 z-[60] -translate-x-1/2 rounded-t-xl border border-b-0 bg-card/90 px-6 pt-1 text-foreground shadow-lg backdrop-blur"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 4px)" }}>
        <ChevronUp className="h-5 w-5" />
      </Button>
    );
  }

  function pickerInhoud() {
    return (<>
          <div className="sticky -top-3 z-10 -mx-4 -mt-3 mb-3 space-y-2 bg-popover px-4 pb-2 pt-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={zoek} onChange={(e) => setZoek(e.target.value)} placeholder="Zoek een widget" aria-label="Zoek widget"
                className="sb-selectable w-full rounded-xl border-0 bg-muted py-2.5 pl-9 pr-3 text-base outline-none sm:text-sm focus:ring-2 focus:ring-ring" />
            </label>
            <div className="sb-picker-filters flex flex-wrap gap-1" role="tablist" aria-label="Categorie">
              {([{ id: "alles", naam: "Alles" }, ...CATEGORIEEN] as const).map((c) => (
                <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}
                  className={cn("shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition", cat === c.id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>{c.naam}</button>
              ))}
            </div>
          </div>
          {CATEGORIEEN.filter((c) => cat === "alles" || cat === c.id).map((c) => {
            const items = WIDGET_LIST.filter((d) => !d.verborgen && d.categorie === c.id && d.naam.toLowerCase().includes(zoek.trim().toLowerCase()));
            if (!items.length) return null;
            return (
          <section key={c.id} className="mb-4 last:mb-0">
          {cat === "alles" && <h3 className="mb-1.5 px-1 text-xs font-medium text-muted-foreground">{c.naam}</h3>}
          <div className="sb-widget-menu-grid grid grid-cols-3 gap-1 sm:grid-cols-5">
            {items.map((d) => {
              const n = counts[d.type] ?? 0;
              return (
                <button key={d.type} onClick={() => add(d.type)} title={n > 0 ? `${d.naam} toevoegen (${n}x open)` : `${d.naam} toevoegen`}
                  className="sb-picker-tile group relative flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-center transition hover:bg-muted active:scale-[.97]">
                  <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl transition group-hover:scale-105" style={{ background: `color-mix(in oklab, ${d.kleur} 13%, var(--card))`, color: d.kleur }}>
                    <d.icoon className="h-6 w-6" />
                    {n > 0 && <span aria-label={`${n}x open`} className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-popover bg-foreground px-1 text-[10px] font-semibold text-background">{n}</span>}
                  </span>
                  <span className="w-full truncate text-[13px] font-medium leading-tight text-foreground">{d.naam}</span>
                </button>
              );
            })}
          </div>
          </section>
            );
          })}
        </>);
  }


  if (opzij) {
    const Inklap = opzij === "links" ? ChevronLeft : ChevronRight;
    return (
      <>
        {/* Verticale menubalk tegen de rand: het bord houdt de volle hoogte. */}
        <nav aria-label="Menubalk" className={cn("sb-dock sb-dock-opzij fixed z-[60] sb-dock-kolom flex w-[84px] flex-col items-center gap-1 rounded-2xl border bg-card/95 p-1.5 shadow-[var(--sb-shadow)] backdrop-blur-xl", opzij === "links" ? "left-2" : "right-2")}
          style={{ top: HEADER_H + 4 }}>
          <DockBtn ref={btnRef} active={menu} onClick={() => setMenu((m) => !m)} icon={LayoutGrid} label="Widgets" badge={tab.widgets.length} />
          <DockBtn active={drawing} onClick={() => setUI({ drawing: !drawing })} icon={PenTool} label="Tekenen" />
          <DockBtn onClick={arrangeAll} icon={WandSparkles} label="Rangschikken" />
          <Button variant="ghost" onClick={() => { setMenu(false); setUI({ dockCollapsed: true, drawing: false }); }} aria-label="Menubalk inklappen" title="Menubalk inklappen" className="h-11 w-full rounded-xl text-muted-foreground hover:bg-muted">
            <Inklap className="h-5 w-5" />
          </Button>
        </nav>
        {tekenbalk}
        {picker}
      </>
    );
  }

  return (
    <>
      <div ref={floating.ref} className="sb-dock fixed left-1/2 z-[60] -translate-x-1/2 rounded-2xl border bg-card/95 shadow-[var(--sb-shadow)] backdrop-blur-xl"
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 12px)", width: drawing ? "min(680px, calc((100vw/var(--sb-zoom,1)) - 16px))" : undefined, ...floating.style }}>
      <nav className="flex items-center justify-center gap-1 p-1.5">
        <Button variant="ghost" size="icon" aria-label="Menubalk verplaatsen" title="Menubalk verplaatsen" className="h-12 w-11 shrink-0 touch-none cursor-grab text-muted-foreground" {...floating.handle}><GripVertical className="h-5 w-5" /></Button>
        <DockBtn ref={btnRef} active={menu} onClick={() => setMenu((m) => !m)} icon={LayoutGrid} label="Widgets" badge={tab.widgets.length} />
        <DockBtn active={drawing} onClick={() => setUI({ drawing: !drawing })} icon={PenTool} label="Tekenen" />
        <DockBtn onClick={arrangeAll} icon={WandSparkles} label="Rangschikken" />
        <Button variant="ghost" onClick={() => { setMenu(false); setUI({ dockCollapsed: true, drawing: false }); }} aria-label="Dock inklappen" className="flex h-12 w-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted">
          <ChevronDown className="h-5 w-5" />
        </Button>
      </nav>
      <div id="sb-draw-tools" />
      </div>
      {picker}
    </>
  );
}

function WidgetPicker({ children, menuRef, onClose }: { children: React.ReactNode; menuRef: React.RefObject<HTMLDivElement | null>; onClose: () => void }) {
  const floating = useFloatingPosition();
  const [vaag, setVaag] = useState(false);
  const tik = useRef(Date.now());
  useEffect(() => {
    const id = setInterval(() => setVaag(Date.now() - tik.current > 10000 && !!document.querySelector("[data-sb-groot]")), 500);
    return () => clearInterval(id);
  }, []);
  const wakker = () => { tik.current = Date.now(); setVaag(false); };
  return <div ref={(node) => { floating.ref.current = node; menuRef.current = node; }} onPointerMove={wakker} onPointerDown={wakker} onWheel={wakker} onKeyDown={wakker}
    className={cn("sb-tool-panel fixed left-1/2 z-[70] transition-[opacity,background-color] duration-500 flex w-[min((94vw/var(--sb-zoom,1)),760px)] max-h-[min((70vh/var(--sb-zoom,1)),calc((100dvh/var(--sb-zoom,1))-24px))] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-2xl", vaag && "opacity-40 !bg-popover/60 backdrop-blur-md")} data-vaag={vaag || undefined}
    style={{ bottom: "calc(env(safe-area-inset-bottom) + 84px)", ...floating.style }}>
    <div className="flex shrink-0 items-center justify-between border-b px-2 py-1">
      <Button variant="ghost" className="h-11 gap-2 touch-none cursor-grab text-muted-foreground" aria-label="Widgetmenu verplaatsen" {...floating.handle}><GripVertical className="h-5 w-5" /><span className="text-sm font-semibold text-foreground">Widgets</span></Button>
      <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Widgetmenu sluiten" onClick={onClose}><X className="h-5 w-5" /></Button>
    </div>
    <div className="sb-tool-scroll min-h-0 overflow-y-auto p-3 pr-4">{children}</div>
  </div>;
}

import { forwardRef } from "react";
const DockBtn = forwardRef<HTMLButtonElement, { active?: boolean; onClick: () => void; icon: typeof Plus; label: string; badge?: number }>(
  ({ active, onClick, icon: Icon, label, badge }, ref) => (
    <Button variant="ghost" aria-label={label} ref={ref} onClick={onClick} aria-pressed={active}
      className={cn("relative flex h-14 min-w-16 flex-col items-center justify-center gap-0.5 rounded-xl px-3 text-foreground transition",
        active ? "bg-primary/10 text-primary" : "hover:bg-muted")}>
      <Icon className="!h-6 !w-6" strokeWidth={1.75} />
      <span className="text-[11px] font-medium">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-semibold text-background">{badge}</span>
      )}
    </Button>
  ),
);
DockBtn.displayName = "DockBtn";

/* Zwevende menuknop: doorschijnend, overal neer te zetten (plek blijft bewaard). Tik = menuutje, slepen = verplaatsen. */
type MenuItem = { label: string; icon: typeof Plus; active?: boolean; onClick: () => void };
const KNOP = 60;
function Menuknop({ open, setOpen, drawing, aantal, items, knopRef }: { open: boolean; setOpen: (v: boolean) => void; drawing: boolean; aantal: number; items: MenuItem[]; knopRef: React.RefObject<HTMLButtonElement | null> }) {
  const [pos, setPos] = useState<{ fx: number; fy: number }>(() => {
    try { const p = JSON.parse(localStorage.getItem("schoolbord:menuknop") ?? ""); if (typeof p?.fx === "number" && typeof p?.fy === "number") return p; } catch { /* standaardplek */ }
    return { fx: 0, fy: 1 };
  });
  const [maat, setMaat] = useState({ w: 1280, h: 720 });
  useEffect(() => { const r = () => setMaat({ w: viewW(), h: viewH() }); r(); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, []);
  const vrijW = maat.w - KNOP - 24, vrijH = maat.h - HEADER_H - KNOP - 24;
  const x = 12 + pos.fx * vrijW, y = HEADER_H + 12 + pos.fy * vrijH;
  const sleep = useRef<{ px: number; py: number; x: number; y: number; bewogen: boolean } | null>(null);
  const paneel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const weg = (e: PointerEvent) => { if (!paneel.current?.contains(e.target as Node) && !knopRef.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", weg); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", weg); document.removeEventListener("keydown", esc); };
  }, [open, setOpen, knopRef]);
  const rechts = x > maat.w / 2, onder = y > (maat.h + HEADER_H) / 2;
  return (
    <>
      <button ref={knopRef} type="button" aria-label="Menu" aria-haspopup="menu" aria-expanded={open} title="Menu (sleep om te verplaatsen)"
        className={cn("sb-menuknop fixed z-[65] flex touch-none select-none items-center justify-center rounded-full border shadow-[var(--sb-shadow)] backdrop-blur-md transition-[background-color,opacity,transform] active:scale-95",
          open || drawing ? "bg-primary text-primary-foreground opacity-100" : "bg-card/55 text-foreground opacity-80 hover:bg-card/90 hover:opacity-100")}
        style={{ left: x, top: y, width: KNOP, height: KNOP }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); sleep.current = { px: e.clientX, py: e.clientY, x, y, bewogen: false }; }}
        onPointerMove={(e) => {
          const s = sleep.current; if (!s) return;
          const k = uiZoom(), dx = (e.clientX - s.px) / k, dy = (e.clientY - s.py) / k;
          if (!s.bewogen && Math.hypot(dx, dy) < 6) return;
          s.bewogen = true;
          setPos({ fx: Math.max(0, Math.min(1, (s.x + dx - 12) / vrijW)), fy: Math.max(0, Math.min(1, (s.y + dy - HEADER_H - 12) / vrijH)) });
        }}
        onPointerUp={() => { const s = sleep.current; sleep.current = null; if (!s) return; if (s.bewogen) { setPos((p) => { localStorage.setItem("schoolbord:menuknop", JSON.stringify(p)); return p; }); } else setOpen(!open); }}
        onPointerCancel={() => { sleep.current = null; }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(!open); } }}>
        {drawing && !open ? <PenTool className="h-7 w-7" /> : <LayoutGrid className="h-7 w-7" strokeWidth={1.75} />}
        {aantal > 0 && !open && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1 text-[11px] font-semibold text-background">{aantal}</span>}
      </button>
      {open && (
        <div ref={paneel} role="menu" aria-label="Menu" className="sb-pop fixed z-[66] flex flex-col gap-1 rounded-2xl border bg-card/95 p-1.5 shadow-[var(--sb-shadow)] backdrop-blur-xl"
          style={{ [rechts ? "right" : "left"]: rechts ? maat.w - x + 8 : x + KNOP + 8, [onder ? "bottom" : "top"]: onder ? maat.h - y - KNOP : y }}>
          {items.map((it) => (
            <button key={it.label} type="button" role="menuitem" onClick={it.onClick} aria-pressed={it.active}
              className={cn("flex h-12 min-w-44 items-center gap-3 rounded-xl px-3 text-left text-[15px] font-medium transition", it.active ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted")}>
              <it.icon className="h-5 w-5" strokeWidth={1.75} />{it.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
