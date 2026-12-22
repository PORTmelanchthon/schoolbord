import { uiZoom, viewW } from "../uiscale";
import { confirmDialog } from "./ConfirmDialog";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Archive, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Download, Eye, EyeOff, FolderOpen, ImagePlus, Menu, School, Maximize, Minimize, Paintbrush, Pencil, Plus, ShieldCheck, X, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MAX_TABS, useBoard, validateTab, validateState } from "../store";
import { useNow } from "../hooks";
import { StyleMenu } from "./StyleMenu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DEFAULT_SCHOOL, SCHOLEN, findSchool } from "../scholen";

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
    <div className="sb-chip hidden whitespace-nowrap px-4 py-2 sm:block text-center font-semibold text-foreground">
      <span className="hidden text-lg lg:inline">{datum.charAt(0).toUpperCase() + datum.slice(1)} <span className="text-muted-foreground/60">·</span> </span>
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
  if (!active) return null;
  return (
    <>
      <Button ref={btn} variant="ghost" onClick={() => setOpen((o) => !o)} aria-label="Klas kiezen"
        className="sb-chip sb-class-picker flex h-11 min-w-[5.5rem] max-w-[min(16rem,30vw)] shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-foreground">
        <span className="min-w-0 truncate" title={active.naam}>{active.naam}</span><ChevronDown className="h-4 w-4 shrink-0" />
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
  const [menu, setMenu] = useState<null | "menu" | "stijl">(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);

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
    // Een los bord is om te delen: de bewaarde klassenlijst gaat niet mee.
    const blob = new Blob([JSON.stringify({ version: 1, app: "schoolbord", tab: { ...tab, namen: undefined } }, null, 2)], { type: "application/json" });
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
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const onLogo = (f?: File) => {
    if (!f) return;
    if (f.size > 1_500_000) { toast.error("Kies een logo kleiner dan 1,5 MB."); return; }
    const r = new FileReader();
    r.onload = () => setSettings({ logo: String(r.result), school: "eigen", logoZichtbaar: true });
    r.readAsDataURL(f);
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
  const [logoOpen, setLogoOpen] = useState(false);
  const logoBtn = useRef<HTMLButtonElement>(null);

  const go = (fn: () => void) => () => { fn(); setMenu(null); };

  return (
    <header className="sb-header sb-kopbalk fixed inset-x-0 top-0 z-50 grid h-16 grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] items-center gap-2 pl-0 pr-3"
      style={{ "--sb-balk": school?.balk ?? "var(--primary)", "--sb-thema": school?.thema ?? "var(--primary)" } as React.CSSProperties}>
      <div className="flex min-w-0 items-center gap-2 self-stretch">
        <button ref={logoBtn} type="button" onClick={() => setLogoOpen((o) => !o)} aria-label="School wisselen" title="School wisselen" aria-haspopup="dialog" aria-expanded={logoOpen}
          className={cn("sb-logo-vlak flex shrink-0 items-center self-stretch transition focus-visible:outline-none", logoOpen && "sb-open")}>
          {settings.logoZichtbaar && logoSrc ? (
            <span className="flex h-11 items-center">
              <img src={logoSrc} alt="Schoollogo" className="h-full w-auto max-w-[160px] object-contain sm:max-w-[210px]" />
            </span>
          ) : (
            <span className="flex h-11 w-11 items-center justify-center text-white"><School className="h-6 w-6" /></span>
          )}
        </button>
        <ClassPicker />
      </div>

      <Clock />

      <div className="flex items-center justify-end"><div className="sb-chip flex items-center gap-0.5 p-0.5">
        <HBtn label={fs ? "Volledig scherm verlaten" : "Volledig scherm"} onClick={toggleFs}>{fs ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}</HBtn>
        <HBtn ref={menuBtn} label="Menu" onClick={() => setMenu((m) => m ? null : "menu")} active={!!menu}><Menu className="h-5 w-5" /></HBtn>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
        <input ref={logoInput} type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" hidden onChange={(e) => { onLogo(e.target.files?.[0]); e.target.value = ""; }} />
      </div></div>

      {logoOpen && <Popover anchor={logoBtn.current} onClose={() => setLogoOpen(false)}>
        <div className="sb-schoolkiezer flex w-[34rem] max-w-full flex-col gap-1 overflow-y-auto text-sm" role="dialog" aria-label="School kiezen">
          <p className="px-1 pb-1 font-semibold">Welke school?</p>
          <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3">
            {SCHOLEN.map((sc) => { const on = schoolId === sc.id; return (
              <button key={sc.id} type="button" aria-pressed={on} onClick={() => { useBoard.getState().setSchool(sc.id); setLogoOpen(false); }}
                className={cn("relative flex flex-col overflow-hidden rounded-xl border-2 text-left transition hover:shadow-md", on ? "border-[color:var(--tint)]" : "border-border hover:border-[color:var(--tint)]")}
                style={{ "--tint": sc.thema } as React.CSSProperties}>
                <span className="flex h-12 items-center justify-center overflow-hidden px-2 py-1.5" style={{ background: sc.balk }}><img src={sc.logo} alt="" className="h-full w-full object-contain" /></span>
                <span className="flex items-center gap-1.5 px-2 py-1.5">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: sc.thema }} />
                  <span className="min-w-0 flex-1 truncate font-medium">{sc.naam}</span>
                </span>
                {on && <span className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full text-white" style={{ background: sc.thema }}><Check className="h-4 w-4" /></span>}
              </button>); })}
          </div>
          <p className="px-1 pt-1 text-xs text-muted-foreground">Logo, kleuren en achtergrond passen zich aan.</p>
          <div className="my-1 h-px bg-border" />
          <div className="sb-logo-acties flex flex-wrap gap-x-1"><MenuItem icon={ImagePlus} onClick={() => { setLogoOpen(false); if (settings.logo && settings.school !== "eigen") setSettings({ school: "eigen", logoZichtbaar: true }); else logoInput.current?.click(); }}>{settings.logo ? "Eigen logo gebruiken" : "Eigen logo uploaden…"}</MenuItem>
          {settings.logo && <MenuItem icon={Trash2} onClick={() => { setSettings({ logo: null, school: DEFAULT_SCHOOL }); setLogoOpen(false); }}>Eigen logo verwijderen</MenuItem>}
          <MenuItem icon={settings.logoZichtbaar ? EyeOff : Eye} onClick={() => { setSettings({ logoZichtbaar: !settings.logoZichtbaar }); setLogoOpen(false); }}>{settings.logoZichtbaar ? "Logo verbergen" : "Logo tonen"}</MenuItem></div>
        </div>
      </Popover>}

      {menu && <Popover anchor={menuBtn.current} align="right" onClose={() => setMenu(null)}>
        {menu === "menu" ? (
          <div className="flex w-72 flex-col gap-0.5 text-sm" role="menu">
            <button type="button" role="menuitem" onClick={() => setMenu("stijl")} className="flex items-center gap-3 rounded-lg p-2 text-left hover:bg-muted">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Paintbrush className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1"><span className="block font-semibold">Bordstijl</span><span className="block text-xs text-muted-foreground">Kleur, widgets en achtergrond</span></span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
            <div className="my-1 h-px bg-border" />
            <p className="px-3 pb-0.5 pt-1 text-xs font-medium text-muted-foreground">Opslaan en openen</p>
            <MenuItem icon={Download} onClick={go(exportTab)}>Deze klas opslaan</MenuItem>
            <MenuItem icon={Archive} onClick={go(exportAll)}>Back-up van alle klassen</MenuItem>
            <MenuItem icon={FolderOpen} onClick={go(() => file.current?.click())}>Bestand openen…</MenuItem>
            <div className="my-1 h-px bg-border" />
            <p className="flex gap-2 px-3 py-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0 text-success" />Alles blijft in deze browser. Geen account, geen tracking. Bestanden uit de viewer zitten niet in een back-up.</p>
          </div>
        ) : (
          <div className="flex flex-col">
            <div className="flex items-center gap-1 pb-1">
              <Button variant="ghost" size="icon" aria-label="Terug naar menu" onClick={() => setMenu("menu")} className="h-9 w-9"><ChevronLeft className="h-5 w-5" /></Button>
              <span className="font-semibold">Bordstijl</span>
            </div>
            <StyleMenu />
          </div>
        )}
      </Popover>}
    </header>
  );
}

import { forwardRef } from "react";
const HBtn = forwardRef<HTMLButtonElement, { label: string; onClick: () => void; children: React.ReactNode; active?: boolean; className?: string }>(
  ({ label, onClick, children, active, className }, ref) => (
    <Button variant="ghost" size="icon" ref={ref} aria-label={label} title={label} onClick={onClick}
      className={cn("flex h-11 w-11 items-center justify-center rounded-lg text-foreground transition hover:bg-muted", active && "bg-muted text-primary", className)}>
      {children}
    </Button>
  ),
);
HBtn.displayName = "HBtn";
