import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Copy, Download, Eye, Info, Maximize, Minimize, Paintbrush, Pencil, Plus, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { MAX_TABS, useBoard, validateTab } from "../store";
import { useNow } from "../hooks";
import { StyleMenu } from "./StyleMenu";
import { cn } from "@/lib/utils";

function Popover({ anchor, onClose, children, align = "left" }: { anchor: HTMLElement | null; onClose: () => void; children: React.ReactNode; align?: "left" | "right" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node) && !anchor?.contains(e.target as Node)) onClose(); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [anchor, onClose]);
  if (!anchor) return null;
  const r = anchor.getBoundingClientRect();
  const style: React.CSSProperties = { top: r.bottom + 8 };
  if (align === "right") style.right = Math.max(8, window.innerWidth - r.right);
  else style.left = Math.max(8, r.left);
  return createPortal(
    <div ref={ref} style={style} className="fixed z-[150] rounded-xl border bg-popover p-2 text-popover-foreground shadow-xl">{children}</div>,
    document.body,
  );
}

function Clock() {
  const now = new Date(useNow(1000));
  const datum = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long" }).format(now);
  const tijd = new Intl.DateTimeFormat("nl-NL", { hour: "2-digit", minute: "2-digit" }).format(now);
  return (
    <div className="whitespace-nowrap px-3 text-center font-semibold text-foreground">
      <span className="hidden text-lg md:inline">{datum.charAt(0).toUpperCase() + datum.slice(1)} <span className="text-accent">•</span> </span>
      <span className="text-2xl tabular-nums md:text-lg">{tijd}</span>
    </div>
  );
}

function TabButton({ id, naam, active }: { id: string; naam: string; active: boolean }) {
  const { setActiveTab, renameTab, duplicateTab, closeTab } = useBoard.getState();
  const tabCount = useBoard((s) => s.tabs.length);
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const press = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (active) ref.current?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [active]);

  return (
    <div ref={ref} className={cn("flex shrink-0 items-center rounded-lg transition", active ? "bg-primary text-primary-foreground shadow" : "text-foreground hover:bg-muted")}>
      {editing ? (
        <input autoFocus defaultValue={naam} maxLength={40}
          onBlur={(e) => { renameTab(id, e.target.value); setEditing(false); }}
          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setEditing(false); }}
          className="sb-selectable w-28 rounded-md bg-card px-2 py-1 text-sm text-foreground outline-none" />
      ) : (
        <button className="px-3 py-1.5 text-sm font-semibold"
          onClick={() => setActiveTab(id)}
          onDoubleClick={() => setEditing(true)}
          onPointerDown={() => { press.current = setTimeout(() => setEditing(true), 600); }}
          onPointerUp={() => clearTimeout(press.current)} onPointerLeave={() => clearTimeout(press.current)}>
          {naam}
        </button>
      )}
      {active && !editing && (
        <button ref={menuBtn} aria-label="Tabblad-acties" onClick={() => setMenu((m) => !m)} className="mr-1 rounded p-0.5 hover:bg-primary-foreground/20">
          <ChevronDown className="h-4 w-4" />
        </button>
      )}
      {menu && (
        <Popover anchor={menuBtn.current} onClose={() => setMenu(false)}>
          <div className="flex w-44 flex-col text-sm">
            <MenuItem icon={Copy} disabled={tabCount >= MAX_TABS} onClick={() => { duplicateTab(id); setMenu(false); }}>Dupliceren</MenuItem>
            <MenuItem icon={Pencil} onClick={() => { setEditing(true); setMenu(false); }}>Hernoemen</MenuItem>
            <MenuItem icon={X} danger onClick={() => {
              setMenu(false);
              const last = tabCount <= 1;
              if (window.confirm(last ? `Het bord "${naam}" leegmaken?` : `Tabblad "${naam}" sluiten? Alles op dit bord verdwijnt.`)) closeTab(id);
            }}>{tabCount <= 1 ? "Bord leegmaken" : "Sluiten"}</MenuItem>
          </div>
        </Popover>
      )}
    </div>
  );
}

function MenuItem({ icon: Icon, children, onClick, danger, disabled }: { icon: typeof Copy; children: React.ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <button disabled={disabled} onClick={onClick} className={cn("flex items-center gap-2 rounded-md px-3 py-2 text-left hover:bg-muted disabled:opacity-40", danger && "text-destructive")}>
      <Icon className="h-4 w-4" /> {children}
    </button>
  );
}

export function Header() {
  const tabs = useBoard((s) => s.tabs);
  const activeTabId = useBoard((s) => s.activeTabId);
  const settings = useBoard((s) => s.settings);
  const { addTab, setSettings, importTab } = useBoard.getState();
  const [fs, setFs] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [info, setInfo] = useState(false);
  const styleBtn = useRef<HTMLButtonElement>(null);
  const infoBtn = useRef<HTMLButtonElement>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const toggleFs = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { toast.error("Volledig scherm wordt niet ondersteund in deze browser."); }
  };

  const exportTab = () => {
    const tab = tabs.find((t) => t.id === activeTabId)!;
    const blob = new Blob([JSON.stringify({ version: 1, app: "schoolbord", tab }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    const safe = tab.naam.replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "bord";
    a.href = URL.createObjectURL(blob);
    a.download = `schoolbord-${safe}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      if (tabs.length >= MAX_TABS) throw new Error("max");
      const json = JSON.parse(await f.text());
      if (json?.version !== 1) throw new Error("versie");
      const tab = validateTab(json.tab);
      if (!tab) throw new Error("structuur");
      importTab(tab);
      toast.success(`"${tab.naam}" geopend als nieuw tabblad.`);
    } catch (e) {
      toast.error((e as Error).message === "max" ? "Je hebt al 10 tabbladen. Sluit er eerst één." : "Dit bestand is geen geldig Schoolbord-bestand.");
    }
    if (file.current) file.current.value = "";
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 grid h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-b border-border/60 bg-card/85 px-3 backdrop-blur-xl">
      <div className="flex min-w-0 items-center gap-2">
        {settings.logoZichtbaar ? (
          <button onClick={() => setSettings({ logoZichtbaar: false })} title="Logo verbergen" className="h-10 shrink-0">
            {settings.logo ? <img src={settings.logo} alt="Schoollogo" className="h-10 w-auto max-w-[140px] object-contain" /> : (
              <span className="flex h-10 items-center gap-2 pr-1">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">S<span className="text-accent">.</span></span>
                <span className="hidden text-base font-bold text-foreground lg:inline">Schoolbord</span>
              </span>
            )}
          </button>
        ) : (
          <button onClick={() => setSettings({ logoZichtbaar: true })} title="Logo tonen" className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted"><Eye className="h-4 w-4" /></button>
        )}
        <div className="sb-scroll-x flex min-w-0 items-center gap-1 overflow-x-auto">
          {tabs.map((t) => <TabButton key={t.id} id={t.id} naam={t.naam} active={t.id === activeTabId} />)}
          <button onClick={addTab} disabled={tabs.length >= MAX_TABS} aria-label="Tabblad toevoegen" title={tabs.length >= MAX_TABS ? "Maximaal 10 tabbladen" : "Tabblad toevoegen"}
            className="shrink-0 rounded-lg p-1.5 text-foreground hover:bg-muted disabled:opacity-30"><Plus className="h-5 w-5" /></button>
        </div>
      </div>

      <Clock />

      <div className="flex items-center justify-end gap-0.5">
        <HBtn ref={styleBtn} label="Bordstijl en achtergrond" onClick={() => setStyleOpen((o) => !o)} active={styleOpen}><Paintbrush className="h-5 w-5" /></HBtn>
        <HBtn label="Exporteren" onClick={exportTab} className="hidden sm:flex"><Download className="h-5 w-5" /></HBtn>
        <HBtn label="Importeren" onClick={() => file.current?.click()} className="hidden sm:flex"><Upload className="h-5 w-5" /></HBtn>
        <HBtn label={fs ? "Volledig scherm verlaten" : "Volledig scherm"} onClick={toggleFs}>{fs ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}</HBtn>
        <HBtn ref={infoBtn} label="Info" onClick={() => setInfo((i) => !i)}><Info className="h-5 w-5" /></HBtn>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
      </div>

      {styleOpen && <Popover anchor={styleBtn.current} align="right" onClose={() => setStyleOpen(false)}><StyleMenu onExport={exportTab} onImport={() => file.current?.click()} /></Popover>}
      {info && (
        <Popover anchor={infoBtn.current} align="right" onClose={() => setInfo(false)}>
          <p className="max-w-64 p-2 text-sm">Schoolbord bewaart alles alleen in deze browser. Geen account, geen tracking.</p>
        </Popover>
      )}
    </header>
  );
}

import { forwardRef } from "react";
const HBtn = forwardRef<HTMLButtonElement, { label: string; onClick: () => void; children: React.ReactNode; active?: boolean; className?: string }>(
  ({ label, onClick, children, active, className }, ref) => (
    <button ref={ref} aria-label={label} title={label} onClick={onClick}
      className={cn("flex h-10 w-10 items-center justify-center rounded-lg text-foreground transition hover:bg-muted", active && "bg-primary text-primary-foreground hover:bg-primary", className)}>
      {children}
    </button>
  ),
);
HBtn.displayName = "HBtn";
