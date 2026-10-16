import { useEffect } from "react";
import { Toaster } from "sonner";
import { Header } from "./components/Header";
import { Dock } from "./components/Dock";
import { DrawLayer } from "./components/DrawLayer";
import { WidgetFrame } from "./components/WidgetFrame";
import { backgroundProps } from "./components/StyleMenu";
import { loadState, useActiveTab, useBoard } from "./store";
import { DOCK_RESERVE, HEADER_H, MOBILE_BP, visualSize } from "./geometry";
import { REGISTRY } from "./registry";
import { cn } from "@/lib/utils";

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
  const drawing = useBoard((s) => s.drawing);
  const mobile = typeof window !== "undefined" && window.innerWidth < MOBILE_BP;
  const contentH = Math.max(0, ...tab.widgets.map((w) => w.y + visualSize(w).h)) + DOCK_RESERVE;
  return (
    <main className={cn("sb-board fixed inset-x-0 bottom-0 z-10", mobile ? "overflow-y-auto overflow-x-hidden" : "overflow-hidden", drawing && "pointer-events-none")}
      style={{ top: HEADER_H }}>
      <div className="relative w-full" style={{ height: mobile ? Math.max(contentH, 100) : "100%" }}>
        {tab.widgets.filter((w) => REGISTRY[w.type]).map((w) => <WidgetFrame key={w.id} widget={w} />)}
        {tab.widgets.length === 0 && (
          <div className="pointer-events-none fixed inset-x-0 flex items-center justify-center p-6" style={{ top: HEADER_H, bottom: DOCK_RESERVE }}>
            <div className="max-w-sm rounded-2xl bg-card/85 p-6 text-center shadow-[var(--sb-shadow)] backdrop-blur">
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
  const bg = useBoard((s) => s.settings.achtergrond);
  useWakeLock();

  useEffect(() => {
    useBoard.getState().hydrate(loadState());
    useBoard.getState().clampAll();
    let t: ReturnType<typeof setTimeout>;
    const onResize = () => { clearTimeout(t); t = setTimeout(() => useBoard.getState().clampAll(), 100); };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const bgp = backgroundProps(bg);
  return (
    <div className={cn("sb-root fixed inset-0", bgp.className)} style={bgp.style}>
      {hydrated && (
        <>
          <Header />
          <Board />
          <DrawLayer />
          <Dock />
        </>
      )}
      <Toaster position="top-center" richColors />
    </div>
  );
}
