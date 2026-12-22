import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useBoard } from "../store";

const KEYS: [string, string][] = [
  ["Spatie", "Timer starten of pauzeren"],
  ["F", "Volledig scherm aan/uit"],
  ["?", "Dit overzicht tonen"],
  ["Ctrl + V", "Screenshot plakken in Bestand / Viewer"],
];

function typing(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
}

/** Globale sneltoetsen; doen niets terwijl je in een tekstvak typt. */
export function Shortcuts() {
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      if (e.key === "?") { e.preventDefault(); setHelp((h) => !h); return; }
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else document.documentElement.requestFullscreen?.().catch(() => {});
        return;
      }
      if (e.code === "Space") {
        if ((e.target as HTMLElement | null)?.closest?.("button")) return;
        const s = useBoard.getState();
        const tab = s.tabs.find((t) => t.id === s.activeTabId);
        const timer = tab?.widgets.find((w) => w.type === "timer" && w.data?.modus !== "stopwatch");
        if (!timer) return;
        e.preventDefault();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const d = timer.data as any;
        if (d.running) s.updateData(timer.id, { running: false, paused: true, remaining: Math.max(0, d.endAt - Date.now()), endAt: null });
        else if (d.remaining > 0) s.updateData(timer.id, { running: true, paused: false, endAt: Date.now() + d.remaining, laatst: d.paused ? d.laatst : d.remaining, done: false });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <Dialog open={help} onOpenChange={setHelp}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader><DialogTitle>Sneltoetsen</DialogTitle></DialogHeader>
        <ul className="space-y-2">
          {KEYS.map(([k, v]) => <li key={k} className="flex items-center justify-between gap-3 text-base"><span>{v}</span><kbd className="rounded-md border bg-muted px-2 py-1 text-sm font-semibold">{k}</kbd></li>)}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
