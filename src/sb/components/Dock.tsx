import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronUp, LayoutGrid, LayoutDashboard, PenTool, Plus, Search, GripVertical, X } from "lucide-react";
import { useActiveTab, useBoard } from "../store";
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

  if (collapsed) {
    return (
      <Button onClick={() => { floating.reset(); setUI({ dockCollapsed: false }); }} aria-label="Dock tonen"
        className="fixed bottom-0 left-1/2 z-[60] -translate-x-1/2 rounded-t-xl border border-b-0 bg-card/90 px-6 pt-1 text-foreground shadow-lg backdrop-blur"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 4px)" }}>
        <ChevronUp className="h-5 w-5" />
      </Button>
    );
  }

  return (
    <>
      <div ref={floating.ref} className="sb-dock fixed left-1/2 z-[60] -translate-x-1/2 rounded-2xl border bg-card/95 shadow-[var(--sb-shadow)] backdrop-blur-xl"
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 12px)", width: drawing ? "min(680px, calc(100vw - 16px))" : undefined, ...floating.style }}>
      <nav className="flex items-center justify-center gap-1 p-1.5">
        <Button variant="ghost" size="icon" aria-label="Menubalk verplaatsen" title="Menubalk verplaatsen" className="h-12 w-11 shrink-0 touch-none cursor-grab text-muted-foreground" {...floating.handle}><GripVertical className="h-5 w-5" /></Button>
        <DockBtn ref={btnRef} active={menu} onClick={() => setMenu((m) => !m)} icon={LayoutGrid} label="Widgets" badge={tab.widgets.length} />
        <DockBtn active={drawing} onClick={() => setUI({ drawing: !drawing })} icon={PenTool} label="Tekenen" />
        <DockBtn onClick={arrangeAll} icon={LayoutDashboard} label="Rangschikken" />
        <Button variant="ghost" onClick={() => { setMenu(false); setUI({ dockCollapsed: true, drawing: false }); }} aria-label="Dock inklappen" className="flex h-12 w-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted">
          <ChevronDown className="h-5 w-5" />
        </Button>
      </nav>
      <div id="sb-draw-tools" />
      </div>
      {menu && createPortal(
        <WidgetPicker menuRef={menuRef} onClose={() => setMenu(false)}>
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <label className="relative mr-1 flex-1 basis-40">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={zoek} onChange={(e) => setZoek(e.target.value)} placeholder="Zoek widget…" aria-label="Zoek widget"
                className="sb-selectable w-full rounded-full border bg-background py-1.5 pl-8 pr-3 text-base outline-none sm:text-sm focus:ring-2 focus:ring-ring" />
            </label>
            {([{ id: "alles", naam: "Alles" }, ...CATEGORIEEN] as const).map((c) => (
              <Button key={c.id} onClick={() => setCat(c.id)}
                className={cn("rounded-full px-3 py-1.5 text-xs font-semibold transition", cat === c.id ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-muted/70")}>{c.naam}</Button>
            ))}
          </div>
          {CATEGORIEEN.filter((c) => cat === "alles" || cat === c.id).map((c) => {
            const items = WIDGET_LIST.filter((d) => !d.verborgen && d.categorie === c.id && d.naam.toLowerCase().includes(zoek.trim().toLowerCase()));
            if (!items.length) return null;
            return (
          <section key={c.id} className="mb-3 last:mb-0">
          <h3 className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"><span className="h-px flex-1 bg-border" />{c.naam}<span className="h-px flex-1 bg-border" /></h3>
          <div className={cn("sb-widget-menu-grid grid grid-cols-2 gap-1.5", items.length >= 3 && "sm:grid-cols-3")}>
            {items.map((d) => {
              const n = counts[d.type] ?? 0;
              return (
                <div key={d.type} className="relative">
                  <Button variant="ghost" onClick={() => add(d.type)}
                    className="flex h-auto w-full items-center gap-1.5 rounded-xl border bg-card p-1.5 pr-9 text-left !h-[52px] transition hover:border-primary hover:shadow-md">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: `${d.kleur}1f`, color: d.kleur }}>
                      <d.icoon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold leading-tight sm:text-sm">{d.naam}</span>
                      {n > 0 && <span className="block truncate text-[11px] leading-tight text-muted-foreground">{n}x open</span>}
                    </span>
                  </Button>
                  <Button variant="ghost" onClick={() => add(d.type)} aria-label={`Nog een ${d.naam} toevoegen`}
                    className="absolute right-1.5 top-1/2 flex !h-7 !min-h-0 !w-7 !min-w-0 -translate-y-1/2 items-center justify-center rounded-md p-0 bg-success text-success-foreground shadow transition hover:scale-110 active:scale-95">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
          </section>
            );
          })}
        </WidgetPicker>,
        document.body,
      )}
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
    className={cn("sb-tool-panel transition-[opacity,background-color] duration-500", vaag && "opacity-40 !bg-popover/60 backdrop-blur-md")} data-vaag={vaag || undefined} data-y="1" data-z="x" data-q="" data-w="" data-k="" data-l="" data-m="" data-n="" data-o="" data-p="" data-r="" data-s="" data-t="" data-u="" data-v="" data-a="" data-b="" data-c="" data-d="" data-e="" data-f="" data-g="" data-h="" data-i="" data-j="" style-placeholder flex w-[min(94vw,760px)] max-h-[min(70vh,calc(100dvh-24px))] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-2xl"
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
      className={cn("relative flex h-12 min-w-16 flex-col items-center justify-center gap-0.5 rounded-xl px-3 text-foreground transition",
        active ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
      <Icon className="h-5 w-5" />
      <span className="text-[11px] font-semibold">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">{badge}</span>
      )}
    </Button>
  ),
);
DockBtn.displayName = "DockBtn";
