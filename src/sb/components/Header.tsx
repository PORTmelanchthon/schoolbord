import { uiZoom, viewW } from "../uiscale";
import { confirmDialog } from "./ConfirmDialog";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Copy, Download, Eye, Info, Maximize, Minimize, Paintbrush, Pencil, Plus, Upload, X, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MAX_TABS, useBoard, validateTab, validateState } from "../store";
import { useNow } from "../hooks";
import { StyleMenu } from "./StyleMenu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEFAULT_SCHOOL, findSchool } from "../scholen";
import { readableOn } from "../theme";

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
  const z = uiZoom();
  const style: React.CSSProperties = { top: r.bottom / z + 8 };
  if (align === "right") style.right = Math.max(8, viewW() - r.right / z);
  else style.left = Math.max(8, r.left / z);
  return createPortal(
    <div ref={ref} style={style} className="fixed z-[150] max-w-[calc((100vw/var(--sb-zoom,1))-16px)] rounded-xl border bg-popover p-2 text-popover-foreground shadow-xl">{children}</div>,
    document.body,
  );
}

function Clock() {
  const now = new Date(useNow(1000));
  const datum = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long" }).format(now);
  const tijd = new Intl.DateTimeFormat("nl-NL", { hour: "2-digit", minute: "2-digit" }).format(now);
  return (
    <div className="hidden whitespace-nowrap px-1 sm:block sm:px-3 text-center font-semibold text-foreground">
      <span className="hidden text-lg md:inline">{datum.charAt(0).toUpperCase() + datum.slice(1)} <span className="text-accent">•</span> </span>
      <span className="text-lg tabular-nums">{tijd}</span>
    </div>
  );
}

function MenuItem({ icon: Icon, children, onClick, danger, disabled }: { icon: typeof Copy; children: React.ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <Button variant="ghost" disabled={disabled} onClick={onClick} className={cn("flex w-full items-center justify-start gap-2 rounded-md px-3 py-2 text-left text-foreground hover:bg-muted hover:text-foreground disabled:opacity-40", danger && "text-destructive")}>
      <Icon className="h-4 w-4" /> {children}
    </Button>
  );
}

function ClassPicker() {
  const tabs = useBoard((s) => s.tabs);
  const activeTabId = useBoard((s) => s.activeTabId);
  const settings = useBoard((s) => s.settings);
  const { addTab, setActiveTab, renameTab, duplicateTab, closeTab } = useBoard.getState();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const active = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const balk = findSchool(settings.school ?? (settings.logo ? "eigen" : DEFAULT_SCHOOL))?.balk;
  const balkStijl = balk ? { background: "rgba(255,255,255,.18)", color: readableOn(balk), boxShadow: "none" } : undefined;
  if (!active) return null;
  return (
    <>
      <Button ref={btn} onClick={() => setOpen((o) => !o)} aria-label="Klas kiezen" style={balkStijl}
        className={cn("sb-class-picker flex min-w-[4.75rem] shrink items-center gap-1 rounded-lg px-2 py-1.5 sm:px-3 text-sm font-semibold shadow", !balk && "bg-primary text-primary-foreground")}>
        <span className="truncate">{active.naam}</span><ChevronDown className="h-4 w-4 shrink-0" />
      </Button>
      {open && (
        <Popover anchor={btn.current} onClose={() => { setOpen(false); setEditing(null); }}>
          <div className="flex w-64 flex-col gap-0.5 text-sm">
            {tabs.map((t) => (
              <div key={t.id} className={cn("group flex items-center rounded-md", t.id === activeTabId ? "bg-primary/10" : "hover:bg-muted")}>
                {editing === t.id ? (
                  <input autoFocus defaultValue={t.naam} maxLength={40}
                    onBlur={(e) => { renameTab(t.id, e.target.value); setEditing(null); }}
                    onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setEditing(null); }}
                    className="sb-selectable m-1 flex-1 rounded border bg-card px-2 py-1 outline-none" />
                ) : (
                  <Button variant="ghost" className={cn("min-w-0 flex-1 justify-start truncate px-3 py-2 text-left text-foreground hover:bg-transparent hover:text-foreground", t.id === activeTabId && "font-semibold text-primary")}
                    onClick={() => { setActiveTab(t.id); setOpen(false); }}>{t.naam}</Button>
                )}
                <Button variant="ghost" size="icon" aria-label="Hernoemen" title="Hernoemen" onClick={() => setEditing(t.id)} className="rounded p-1.5 text-muted-foreground hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="icon" aria-label="Dupliceren" title="Dupliceren" disabled={tabs.length >= MAX_TABS} onClick={() => duplicateTab(t.id)} className="rounded p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-30"><Copy className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="icon" aria-label={tabs.length <= 1 ? "Leegmaken" : "Sluiten"} title={tabs.length <= 1 ? "Leegmaken" : "Sluiten"} onClick={() => {
                  const last = tabs.length <= 1;
                  setOpen(false);
                  confirmDialog(last ? `Laatste klas "${t.naam}" verwijderen?` : `Klas "${t.naam}" sluiten?`, { body: "Alle widgets en tekeningen op dit bord verdwijnen.", ok: last ? "Klas verwijderen" : "Klas sluiten" }).then((ok) => { if (ok) closeTab(t.id); });
                }} className="mr-1 rounded p-1.5 text-destructive hover:bg-muted"><X className="h-3.5 w-3.5" /></Button>
              </div>
            ))}
            <div className="my-1 h-px bg-border" />
            <MenuItem icon={Trash2} danger onClick={() => {
              setOpen(false);
              confirmDialog("Alle borden verwijderen?", { body: "Alle klassen, widgets en tekeningen verdwijnen. Je begint met een leeg bord Klas 1. Logo, kleuren en achtergrond gaan terug naar standaard Melanchthon.", ok: "Alle borden verwijderen" }).then(ok => { if (ok) useBoard.getState().resetBoards(); });
            }}>Alle borden verwijderen</MenuItem>
            <MenuItem icon={Plus} disabled={tabs.length >= MAX_TABS} onClick={() => addTab()}>{tabs.length >= MAX_TABS ? "Maximaal 10 klassen" : "Klas toevoegen"}</MenuItem>
          </div>
        </Popover>
      )}
    </>
  );
}

export function Header() {
  const tabs = useBoard((s) => s.tabs);
  const activeTabId = useBoard((s) => s.activeTabId);
  const settings = useBoard((s) => s.settings);
  const { setSettings, importTab, importBackup } = useBoard.getState();
  const [fs, setFs] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const exportBtn = useRef<HTMLButtonElement>(null);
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
    const tab = tabs.find((t) => t.id === activeTabId);
    if (!tab) return;
    const blob = new Blob([JSON.stringify({ version: 1, app: "schoolbord", tab }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    const safe = tab.naam.replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "bord";
    a.href = URL.createObjectURL(blob);
    a.download = `schoolbord-${safe}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const exportAll = () => {
    const blob = new Blob([JSON.stringify({ app: "schoolbord", version: 1, activeTabId, settings, tabs }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `schoolbord-alle-klassen-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); setExportOpen(false);
  };

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const json = JSON.parse(await f.text());
      if (json?.version !== 1) throw new Error("versie");
      if (Array.isArray(json.tabs)) {
        const state = validateState(json);
        if (!state) throw new Error("structuur");
        const ok = await confirmDialog("Alle klassen uit de back-up herstellen?", { body: "Dit vervangt de huidige borden en huisstijl. Bestanden uit Bestand / Viewer zijn apart op dit apparaat opgeslagen en zitten niet in deze back-up.", ok: "Back-up herstellen" });
        if (ok) { importBackup(state); toast.success("Alle klassen hersteld."); }
        return;
      }
      if (tabs.length >= MAX_TABS) throw new Error("max");
      const tab = validateTab(json.tab);
      if (!tab) throw new Error("structuur");
      importTab(tab);
      toast.success(`"${tab.naam}" geopend als nieuw tabblad.`);
    } catch (e) {
      toast.error((e as Error).message === "max" ? "Je hebt al 10 tabbladen. Sluit er eerst één." : "Dit bestand is geen geldig Schoolbord-bestand.");
    }
    finally { if (file.current) file.current.value = ""; }
  };

  const schoolId = settings.school ?? (settings.logo ? "eigen" : DEFAULT_SCHOOL);
  const school = findSchool(schoolId);
  const logoSrc = school ? school.logo : schoolId === "eigen" ? settings.logo : null;
  const balk = school?.balk;
  const fg = balk ? readableOn(balk) : undefined;
  const balkStyle = balk ? { background: balk, borderColor: "transparent" } : undefined;
  const varStyle = balk && fg ? ({ color: fg, "--foreground": fg, "--muted-foreground": fg, "--accent": "rgba(255,255,255,.18)", "--accent-foreground": fg, "--muted": "rgba(255,255,255,.18)" } as React.CSSProperties) : undefined;

  return (
    <header style={balkStyle} className="sb-header fixed inset-x-0 top-0 z-50 grid h-16 grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-b border-border/60 bg-card/85 px-3 backdrop-blur-xl">
      <div style={varStyle} className="contents">
      <div className="flex min-w-0 items-center gap-2">
        {settings.logoZichtbaar && logoSrc ? (
          <Button variant="ghost" onClick={() => setSettings({ logoZichtbaar: false })} title="Logo verbergen" className="sb-logo-btn h-12 min-w-0 shrink">
            <img src={logoSrc} alt="Schoollogo" className="h-7 w-auto max-w-[140px] object-contain object-left sm:h-[44px] sm:max-w-[240px]" />
          </Button>
        ) : (
          <Button variant="ghost" onClick={() => setSettings({ logoZichtbaar: true })} title="Logo tonen" className="sb-logo-btn shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted"><Eye className="h-4 w-4" /></Button>
        )}
        <ClassPicker />
      </div>

      <Clock />

      <div className="flex items-center justify-end gap-0.5">
        <HBtn ref={styleBtn} label="Bordstijl en achtergrond" onClick={() => setStyleOpen((o) => !o)} active={styleOpen}><Paintbrush className="h-5 w-5" /></HBtn>
        <HBtn ref={exportBtn} label="Exporteren" onClick={() => setExportOpen(v => !v)} className="hidden sm:flex"><Download className="h-5 w-5" /></HBtn>
        <HBtn label="Importeren" onClick={() => file.current?.click()} className="hidden sm:flex"><Upload className="h-5 w-5" /></HBtn>
        <HBtn label={fs ? "Volledig scherm verlaten" : "Volledig scherm"} onClick={toggleFs}>{fs ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}</HBtn>
        <HBtn ref={infoBtn} label="Info" onClick={() => setInfo((i) => !i)}><Info className="h-5 w-5" /></HBtn>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
      </div>
      </div>

      {exportOpen && <Popover anchor={exportBtn.current} align="right" onClose={() => setExportOpen(false)}>
        <MenuItem icon={Download} onClick={() => { exportTab(); setExportOpen(false); }}>Deze klas exporteren</MenuItem>
        <MenuItem icon={Download} onClick={exportAll}>Alle klassen exporteren</MenuItem>
        <p className="max-w-72 px-3 py-2 text-xs text-muted-foreground">Borden en instellingen; PDF’s en afbeeldingen uit de viewer blijven op dit apparaat.</p>
      </Popover>}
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
    <Button variant="ghost" size="icon" ref={ref} aria-label={label} title={label} onClick={onClick}
      className={cn("flex h-11 w-11 items-center justify-center rounded-lg text-foreground transition hover:bg-muted", active && "bg-primary text-primary-foreground hover:bg-primary", className)}>
      {children}
    </Button>
  ),
);
HBtn.displayName = "HBtn";
