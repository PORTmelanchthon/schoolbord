import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Check, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { boardSize, useActiveTab, useBoard } from "../store";
import { mogelijkeIndelingen, volgendeDraai, visualSize } from "../geometry";
import { REGISTRY } from "../registry";
import type { Tab } from "../types";
import { cn } from "@/lib/utils";

const ongedaan = (oud: Tab) => toast("Bord gerangschikt", { id: "rangschikken", duration: 8000, action: { label: "Ongedaan maken", onClick: () => useBoard.getState().herstelIndeling(oud) } });

/** Rangschikt het bord en geeft de oude indeling terug als er iets te kiezen valt, anders null. */
export function startRangschikken(): Tab | null {
  const s = useBoard.getState();
  const oud = s.tabs.find((t) => t.id === s.activeTabId);
  if (!oud) return null;
  if (!oud.widgets.length) { toast("Zet eerst widgets op het bord", { id: "rangschikken" }); return null; }
  s.arrangeAll();
  if (oud.widgets.filter((w) => !w.locked).length > 1) return oud;
  if (!oud.arranged) ongedaan(oud);
  return null;
}

/** Keuzebalk onder in beeld: elk voorbeeldje laat met de eigen widgets zien hoe het bord wordt. Tikken past het meteen toe. */
export function Indelingen({ oud, onClose }: { oud: Tab; onClose: () => void }) {
  const tab = useActiveTab();
  const ref = useRef<HTMLDivElement>(null);
  const [, opnieuw] = useState(0);
  const { arrangeAll, herstelIndeling } = useBoard.getState();

  useEffect(() => {
    const dicht = () => { if (!oud.arranged) ongedaan(oud); onClose(); };
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) dicht(); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && dicht();
    const maat = () => opnieuw((n) => n + 1);
    document.addEventListener("pointerdown", down); document.addEventListener("keydown", key); window.addEventListener("resize", maat);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); window.removeEventListener("resize", maat); };
  }, [oud, onClose]);
  // Andere klas geopend: deze keuze hoort bij de vorige.
  useEffect(() => { if (tab.id !== oud.id) onClose(); }, [tab.id, oud.id, onClose]);

  const b = boardSize();
  const draai = tab.arrangeDraai ?? 0;
  const opties = mogelijkeIndelingen(tab.widgets, b.w, b.h, draai);
  const variant = tab.arrangeVariant ?? 0;
  const gekozen = opties.find((o) => o.variant === variant) ?? opties[0];
  const wissel = volgendeDraai(tab.widgets, b.w, b.h, variant, draai);
  const knop = "flex h-full min-h-[76px] w-[68px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl text-[12px] font-semibold transition hover:bg-muted active:scale-[.97] disabled:opacity-35";

  return (
    <div ref={ref} role="toolbar" aria-label="Kies een indeling"
      className="fixed left-1/2 z-[66] flex max-w-[calc(100%-12px)] -translate-x-1/2 items-stretch gap-0.5 rounded-2xl border bg-card p-1.5 text-foreground shadow-[var(--sb-shadow)]"
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 6px)" }}>
      {opties.map((o) => {
        const aan = o === gekozen;
        return (
          <button key={o.variant} type="button" aria-pressed={aan} onClick={() => arrangeAll(o.variant, draai)}
            className={cn("flex w-[92px] min-w-0 shrink flex-col items-center justify-center gap-1 rounded-xl p-1 text-[12px] font-semibold transition active:scale-[.97]", aan ? "bg-primary/10 text-primary" : "hover:bg-muted")}>
            <span aria-hidden className={cn("relative block w-full max-w-[84px] overflow-hidden rounded-md bg-muted", aan && "ring-2 ring-primary")} style={{ aspectRatio: `${b.w} / ${b.h}`, maxHeight: 64 }}>
              {o.widgets.map((w) => {
                const d = REGISTRY[w.type], m = visualSize(w);
                if (!d) return null;
                return (
                  <span key={w.id} className="absolute flex items-center justify-center rounded-[3px]"
                    style={{ left: `${(w.x / b.w) * 100}%`, top: `${(w.y / b.h) * 100}%`, width: `${(m.w / b.w) * 100}%`, height: `${(m.h / b.h) * 100}%`, background: `color-mix(in oklab, ${d.kleur} 28%, var(--card))`, color: d.kleur }}>
                    <d.icoon className="h-3 w-3 max-h-full max-w-full" />
                  </span>
                );
              })}
            </span>
            <span className="w-full truncate text-center leading-tight">{o.naam}</span>
          </button>
        );
      })}
      {opties.length === 1 && <p className="flex w-36 items-center px-2 text-[13px] leading-snug text-muted-foreground">Met deze widgets past er maar één indeling.</p>}
      <span aria-hidden className="mx-1 my-2 w-px shrink-0 bg-border" />
      <button type="button" className={knop} disabled={wissel === null} title="Widgets van plek laten wisselen" onClick={() => wissel !== null && arrangeAll(variant, wissel)}><ArrowLeftRight className="h-5 w-5" />Wisselen</button>
      <button type="button" className={knop} title="Terug naar hoe het bord stond" onClick={() => { herstelIndeling(oud); onClose(); }}><Undo2 className="h-5 w-5" />Terug</button>
      <button type="button" className={cn(knop, "bg-primary text-primary-foreground hover:bg-primary/90")} onClick={onClose}><Check className="h-5 w-5" />Klaar</button>
    </div>
  );
}
