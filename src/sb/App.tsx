import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Toaster } from "sonner";
import { Header } from "./components/Header";
import { Dock } from "./components/Dock";
import { DrawLayer } from "./components/DrawLayer";
import { WidgetFrame } from "./components/WidgetFrame";
import { BoardBackground } from "./components/BoardBackground";
import { loadState, useActiveTab, useBoard } from "./store";
import { DOCK_RESERVE, HEADER_H, visualSize } from "./geometry";
import { REGISTRY } from "./registry";
import { cn } from "@/lib/utils";
import { applyTheme, DEFAULT_THEME } from "./theme";
import { ConfirmHost } from "./components/ConfirmDialog";
import { Button } from "@/components/ui/button";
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
  const [mobile, setMobile] = useState(false);
  const [activeWidget, setActiveWidget] = useState("");
  useEffect(() => { const resize = () => setMobile(window.innerWidth < 768); resize(); window.addEventListener("resize", resize); return () => window.removeEventListener("resize", resize); }, []);
  const current = tab.widgets.some(w => w.id === activeWidget) ? activeWidget : tab.widgets[0]?.id ?? "";
  const contentH = Math.max(0, ...tab.widgets.map((w) => w.y + visualSize(w).h)) + DOCK_RESERVE;
  return (
    <main className={cn("sb-board fixed inset-x-0 bottom-0 z-10", "overflow-y-auto overflow-x-hidden", drawing && "sb-drawing-active")}
      style={{ top: HEADER_H }} data-sb-mobile={mobile ? "" : undefined}>
      {mobile && tab.widgets.length > 1 && <nav aria-label="Widgets wisselen" className="sb-mobile-tabs fixed inset-x-0 z-30 flex gap-1 overflow-x-auto border-b bg-card p-1" style={{ top: HEADER_H }}>{tab.widgets.map(w => <Button key={w.id} variant={current === w.id ? "secondary" : "ghost"} className="h-10 shrink-0" aria-pressed={current === w.id} onClick={() => setActiveWidget(w.id)}>{REGISTRY[w.type]?.naam ?? w.type}</Button>)}</nav>}
      <div className="relative w-full" style={{ height: Math.max(contentH, 100) }}>
        {tab.widgets.filter((w) => REGISTRY[w.type]).map((w) => <WidgetFrame key={w.id} widget={w} mobileView={mobile} mobileActive={current === w.id} mobileTabs={tab.widgets.length > 1} />)}
        {tab.widgets.length === 0 && !leegVerborgen && (
          <div className="pointer-events-none fixed inset-x-0 flex items-center justify-center p-6" style={{ top: HEADER_H, bottom: DOCK_RESERVE }}>
            <div className="relative max-w-sm rounded-2xl bg-card/85 p-6 text-center shadow-[var(--sb-shadow)] backdrop-blur pointer-events-auto">
              <button type="button" aria-label="Melding sluiten" onClick={() => useBoard.getState().setSettings({ leegBordVerborgen: true })}
                className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
              <p className="text-lg font-bold text-foreground">Een leeg bord voor “{tab.naam}”</p>
              <p className="mt-1 text-sm text-muted-foreground">Tik onderaan op <b>Widgets</b> om een timer, stoplicht, namenkiezer en meer toe te voegen.</p>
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
  useEffect(() => { applyTheme(themakleur ?? DEFAULT_THEME); }, [themakleur]);

  useWakeLock();

  useEffect(() => {
    useBoard.getState().hydrate(loadState());
    useBoard.getState().clampAll();
    let t: ReturnType<typeof setTimeout>;
    const onResize = () => { clearTimeout(t); t = setTimeout(() => useBoard.getState().clampAll(), 100); };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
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
        </>
      )}
      <Toaster position="top-center" richColors />
    </div>
  );
}
