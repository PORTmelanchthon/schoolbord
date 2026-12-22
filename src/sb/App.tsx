import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Toaster } from "sonner";
import { Header } from "./components/Header";
import { Dock } from "./components/Dock";
import { DrawLayer } from "./components/DrawLayer";
import { WidgetFrame } from "./components/WidgetFrame";
import { BoardBackground } from "./components/BoardBackground";
import { balkKant, loadState, useActiveTab, useBoard } from "./store";
import { DOCK_RESERVE, HEADER_H, SIDE_W, visualSize } from "./geometry";
import { REGISTRY } from "./registry";
import { cn } from "@/lib/utils";
import { applyTheme, DEFAULT_THEME } from "./theme";
import { applyUiZoom, viewW } from "./uiscale";
import { ConfirmHost } from "./components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Wekker } from "./components/Wekker";
import { Shortcuts } from "./components/Shortcuts";

function useWakeLock() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    const req = async () => { try { if (nav.wakeLock && document.visibilityState === "visible") lock = await nav.wakeLock.request("screen"); } catch { /* stil */ } };
    req();
    const vis = () => document.visibilityState === "visible" && req();
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); lock?.release().catch(() => {}); };
  }, []);
}

function Board() {
  const tab = useActiveTab();
  const leegVerborgen = useBoard((s) => s.settings.leegBordVerborgen === true);
  const drawing = useBoard((s) => s.drawing);
  const menuPlek = useBoard((s) => s.settings.menuPlek ?? "zwevend");
  const dockCollapsed = useBoard((s) => s.dockCollapsed);
  useBoard((s) => s.balkRand);
  const kant = balkKant();
  const [mobile, setMobile] = useState(false);
  const [activeWidget, setActiveWidget] = useState("");
  const prevCount = useRef(tab.widgets.length);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { const resize = () => setMobile(viewW() < 768); resize(); window.addEventListener("resize", resize); return () => window.removeEventListener("resize", resize); }, []);
  useEffect(() => {
    if (tab.widgets.length > prevCount.current) { const last = tab.widgets.at(-1); if (last) setActiveWidget(last.id); }
    prevCount.current = tab.widgets.length;
  }, [tab.widgets]);
  const current = tab.widgets.some(w => w.id === activeWidget) ? activeWidget : tab.widgets[0]?.id ?? "";
  const contentH = Math.max(0, ...tab.widgets.map((w) => w.y + visualSize(w).h)) + DOCK_RESERVE;
  const onTouchStart = (e: React.TouchEvent) => {
    if (!mobile || tab.widgets.length < 2 || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t) swipeStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = swipeStart.current; swipeStart.current = null;
    if (!start || !mobile || tab.widgets.length < 2) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - start.x, dy = t.clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dy) > 45) return;
    const idx = tab.widgets.findIndex(w => w.id === current);
    if (idx < 0) return;
    const next = tab.widgets[(idx + (dx < 0 ? 1 : -1) + tab.widgets.length) % tab.widgets.length];
    if (next) setActiveWidget(next.id);
  };
  return (
    <main className={cn("sb-board fixed inset-x-0 bottom-0 z-10", mobile ? "overflow-y-auto overflow-x-hidden" : "overflow-hidden", drawing && "sb-drawing-active")}
      style={{ top: HEADER_H, ...(!mobile && (kant === "links" || kant === "rechts") ? { [kant === "links" ? "left" : "right"]: SIDE_W } : {}) }} data-sb-mobile={mobile ? "" : undefined} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {mobile && tab.widgets.length > 1 && <nav aria-label="Widgets wisselen" className="sb-mobile-tabs pointer-events-auto fixed inset-x-0 z-30 flex gap-1 overflow-x-auto border-b bg-card p-1" style={{ top: "calc(64px + env(safe-area-inset-top))" }}>{tab.widgets.map(w => <Button key={w.id} variant={current === w.id ? "secondary" : "ghost"} className="h-10 shrink-0" aria-pressed={current === w.id} onClick={() => setActiveWidget(w.id)}>{REGISTRY[w.type]?.naam ?? w.type}</Button>)}</nav>}
      <div className="relative w-full" style={{ height: mobile ? Math.max(contentH, 100) : "100%" }}>
        {tab.widgets.filter((w) => REGISTRY[w.type]).map((w) => <WidgetFrame key={w.id} widget={w} mobileView={mobile} mobileActive={current === w.id} mobileTabs={tab.widgets.length > 1} />)}
        {tab.widgets.length === 0 && !leegVerborgen && !drawing && (
          <div className="pointer-events-none fixed inset-x-0 flex items-center justify-center p-6" style={{ top: HEADER_H, bottom: DOCK_RESERVE }}>
            <div className="relative max-w-sm rounded-2xl bg-card/85 p-6 text-center shadow-[var(--sb-shadow)] backdrop-blur pointer-events-auto">
              <button type="button" aria-label="Melding sluiten" onClick={() => useBoard.getState().setSettings({ leegBordVerborgen: true })}
                className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
              <p className="text-lg font-bold text-foreground">Een leeg bord voor “{tab.naam}”</p>
              <p className="mt-1 text-sm text-muted-foreground">Tik op het <b>plusje</b> en kies <b>Widgets</b> om een timer, stoplicht, namenkiezer en meer toe te voegen.</p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export function SchoolbordApp() {
  const hydrated = useBoard((s) => s.hydrated);
  const themakleur = useBoard((s) => s.settings.themakleur);
  useEffect(() => { applyUiZoom(); const r = () => applyUiZoom(); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, []);
  useEffect(() => { applyTheme(themakleur ?? DEFAULT_THEME); }, [themakleur]);
  const menuPlek = useBoard((s) => s.settings.menuPlek);
  const dockCollapsed = useBoard((s) => s.dockCollapsed);
  const balkRand = useBoard((s) => s.balkRand);
  // menubalk verplaatst of ingeklapt: het bord wordt breder of hoger, widgets schalen mee
  useEffect(() => { if (useBoard.getState().hydrated) useBoard.getState().clampAll(); }, [menuPlek, dockCollapsed, balkRand]);

  useWakeLock();

  useEffect(() => {
    useBoard.getState().hydrate(loadState());
    useBoard.getState().clampAll();
    let t: ReturnType<typeof setTimeout>;
    const onResize = () => { clearTimeout(t); t = setTimeout(() => useBoard.getState().clampAll(), 100); };
    window.addEventListener("resize", onResize);
    // iPad/iPhone: de werkelijke hoogte verandert als de adresbalk in- of uitklapt
    window.visualViewport?.addEventListener("resize", onResize);
    const bord = document.querySelector(".sb-board");
    const ro = bord ? new ResizeObserver(onResize) : null;
    if (bord) ro?.observe(bord);
    return () => { window.removeEventListener("resize", onResize); window.visualViewport?.removeEventListener("resize", onResize); ro?.disconnect(); };
  }, []);

  return (
    <div className="sb-root fixed inset-0">
      {hydrated && (
        <>
          <BoardBackground />
          <Header />
          <Board />
          <DrawLayer />
          <Dock />
          <ConfirmHost />
          <Shortcuts />
          <Wekker />
        </>
      )}
      <Toaster position="top-center" richColors />
    </div>
  );
}
