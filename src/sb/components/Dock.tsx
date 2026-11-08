import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronUp, LayoutGrid, LayoutDashboard, PenTool, Plus, Search } from "lucide-react";
import { useActiveTab, useBoard } from "../store";
import { CATEGORIEEN, WIDGET_LIST, type Categorie } from "../registry";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Dock() {
  const tab = useActiveTab();
  const drawing = useBoard((s) => s.drawing);
  const collapsed = useBoard((s) => s.dockCollapsed);
  const { setUI, addWidget, arrangeAll } = useBoard.getState();
  const [menu, setMenu] = useState(false);
  const [cat, setCat] = useState<Categorie | "alles">("alles");
  const [zoek, setZoek] = useState("");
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
    const d = WIDGET_LIST.find((x) => x.type === type)!;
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
      <Button onClick={() => setUI({ dockCollapsed: false })} aria-label="Dock tonen"
        className="fixed bottom-0 left-1/2 z-[60] -translate-x-1/2 rounded-t-xl border border-b-0 bg-card/90 px-6 pt-1 text-foreground shadow-lg backdrop-blur"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 4px)" }}>
        <ChevronUp className="h-5 w-5" />
      </Button>
    );
  }

  return (
    <>
      <nav className="sb-dock fixed left-1/2 z-[60] flex -translate-x-1/2 items-center gap-1 rounded-2xl border bg-card/90 p-1.5 shadow-[var(--sb-shadow)] backdrop-blur-xl"
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 12px)" }}>
        <DockBtn ref={btnRef} active={menu} onClick={() => setMenu((m) => !m)} icon={LayoutGrid} label="Widgets" badge={tab.widgets.length} />
        <DockBtn active={drawing} onClick={() => setUI({ drawing: !drawing })} icon={PenTool} label="Tekenen" />
        <DockBtn onClick={arrangeAll} icon={LayoutDashboard} label="Rangschikken" />
        <Button variant="ghost" onClick={() => { setMenu(false); setUI({ dockCollapsed: true }); }} aria-label="Dock inklappen" className="flex h-12 w-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted">
          <ChevronDown className="h-5 w-5" />
        </Button>
      </nav>
      {menu && createPortal(
        <div ref={menuRef} className="fixed left-1/2 z-[70] w-[min(94vw,660px)] -translate-x-1/2 overflow-y-auto rounded-2xl border bg-popover p-3 text-popover-foreground shadow-2xl"
          style={{ bottom: "calc(env(safe-area-inset-bottom) + 84px)", maxHeight: "70vh" }}>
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
          <h3 className="mb-1.5 px-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">{c.naam}</h3>
          <div className="sb-widget-menu-grid grid grid-cols-1 gap-2 sm:grid-cols-2">
            {items.map((d) => {
              const n = counts[d.type] ?? 0;
              return (
                <div key={d.type} className="relative">
                  <Button variant="ghost" onClick={() => add(d.type)}
                    className="flex w-full items-center gap-3 rounded-xl border bg-card p-3 pr-14 text-left min-h-[64px] transition hover:border-primary hover:shadow-md">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `${d.kleur}1f`, color: d.kleur }}>
                      <d.icoon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-snug">{d.naam}</span>
                      <span className="text-xs text-muted-foreground">{n > 0 ? `${n}x open` : d.omschrijving ?? ""}</span>
                    </span>
                  </Button>
                  <Button variant="ghost" onClick={() => add(d.type)} aria-label={`Nog een ${d.naam} toevoegen`}
                    className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-success text-success-foreground shadow transition hover:scale-110 active:scale-95">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
          </section>
            );
          })}
        </div>,
        document.body,
      )}
    </>
  );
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
