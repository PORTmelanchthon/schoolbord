import { useState } from "react";
import { PartyPopper, RotateCcw } from "lucide-react";
import type { WidgetProps } from "../registry";
import { playSound } from "../audio";
import { cn } from "@/lib/utils";

export const WERKHOUDING = [
  { id: "stil", emoji: "🤫", label: "Stilte", sub: "Iedereen werkt in stilte", kleur: "#E5484D" },
  { id: "fluister", emoji: "💬", label: "Fluisteren", sub: "Zacht met je buur", kleur: "#F08A24" },
  { id: "overleg", emoji: "👥", label: "Overleggen", sub: "Samen in je groepje", kleur: "#22A06B" },
  { id: "klassikaal", emoji: "🗣️", label: "Klassikaal", sub: "Eén spreekt, de rest luistert", kleur: "#00447C" },
] as const;

export function Werkhouding({ data, update }: WidgetProps) {
  const actief = WERKHOUDING.find((w) => w.id === data.stand) ?? WERKHOUDING[0];
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div key={actief.id} className="sb-pop flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl text-center"
        style={{ background: `color-mix(in oklab, ${actief.kleur} 12%, var(--card))` }}>
        <span className="sb-wh-emoji text-[clamp(1.5rem,min(22cqw,26cqh),14rem)] leading-none">{actief.emoji}</span>
        <span className="mt-1 text-[clamp(1rem,min(13cqw,13cqh),8rem)] font-bold" style={{ color: actief.kleur }}>{actief.label}</span>
        <span className="sb-wh-sub text-[clamp(0.8rem,5cqmin,2.6rem)] text-muted-foreground">{actief.sub}</span>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-1.5 @[38rem]:grid-cols-4">
        {WERKHOUDING.map((w) => (
          <button key={w.id} onClick={() => update({ stand: w.id })} aria-pressed={w.id === actief.id} title={w.label}
            className={cn("sb-wh-knop flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-1 py-[clamp(0.5rem,2.2cqh,1.4rem)] text-[clamp(0.75rem,3cqmin,1.6rem)] font-semibold transition active:scale-[.98]", w.id === actief.id ? "text-primary-foreground" : "text-foreground")}
            style={{ background: w.id === actief.id ? w.kleur : `color-mix(in oklab, ${w.kleur} 12%, var(--card))` }}>
            <span aria-hidden className="sb-wh-dot h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: w.id === actief.id ? "currentColor" : w.kleur }} /><span className="sb-wh-label min-w-0 leading-tight">{w.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const CONFETTI = ["#EE257D", "#00447C", "#F08A24", "#22A06B", "#7C5CFF", "#E5B800"];

export function Verjaardag({ data, update }: WidgetProps) {
  const leeftijd = Math.min(20, Math.max(1, Number(data.leeftijd) || 13));
  const uit: number[] = Array.isArray(data.uit) ? data.uit : [];
  const [feest, setFeest] = useState(0);
  const kaarsen = Math.min(leeftijd, 10);
  const vier = () => { setFeest((f) => f + 1); playSound("verjaardag", 0.8); };
  const blaas = (i: number) => {
    if (uit.includes(i)) return;
    const nieuw = [...uit, i];
    update({ uit: nieuw });
    if (nieuw.length === kaarsen) { setFeest((f) => f + 1); playSound("applaus", 0.8); }
  };
  return (
    <div className="relative flex h-full flex-col items-center gap-2 overflow-hidden p-3">
      <input className="sb-selectable w-full rounded-lg border bg-background px-2 py-1 text-center text-[clamp(1rem,6cqw,2rem)] font-black text-accent outline-none focus:ring-2 focus:ring-ring"
        value={data.naam ?? ""} onChange={(e) => update({ naam: e.target.value })} placeholder="Naam van de jarige" aria-label="Naam jarige" />
      <div className="flex flex-1 items-end justify-center">
        <svg viewBox="0 0 220 170" className="h-full max-h-[260px] w-auto">
          <ellipse cx="110" cy="160" rx="100" ry="8" fill="currentColor" opacity="0.1" />
          <rect x="30" y="100" width="160" height="58" rx="10" fill="#F6C6D8" />
          <path d="M30 112 q20 14 40 0 t40 0 t40 0 t40 0 v-6 a10 10 0 0 0 -10 -6 h-140 a10 10 0 0 0 -10 6z" fill="#FFF4F8" />
          <rect x="45" y="70" width="130" height="36" rx="8" fill="#EE257D" />
          <path d="M45 80 q16 10 32 0 t32 0 t33 0 t33 0 v-2 a8 8 0 0 0 -8 -8 h-114 a8 8 0 0 0 -8 8z" fill="#FFF4F8" />
          {[50, 80, 110, 140, 170].map((x) => <circle key={x} cx={x} cy={135} r="4" fill="#00447C" />)}
          {Array.from({ length: kaarsen }, (_, i) => {
            const x = 60 + (100 / Math.max(1, kaarsen - 1 || 1)) * (kaarsen === 1 ? 0.5 : i);
            const brandt = !uit.includes(i);
            return (
              <g key={i} onClick={() => blaas(i)} className="cursor-pointer">
                <rect x={x - 3} y={42} width="6" height="28" rx="2" fill={CONFETTI[i % CONFETTI.length]} />
                {brandt ? (
                  <g className="sb-flame" style={{ transformOrigin: `${x}px 40px` }}>
                    <ellipse cx={x} cy={33} rx="6" ry="10" fill="#F08A24" opacity="0.35" />
                    <ellipse cx={x} cy={34} rx="3.5" ry="7" fill="#FFD23F" />
                  </g>
                ) : <path d={`M${x} 40 q-4 -8 1 -14 q4 -6 -1 -12`} stroke="#94a3b8" strokeWidth="1.5" fill="none" opacity="0.7" />}
                <rect x={x - 10} y={20} width="20" height="50" fill="transparent" />
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-xs text-muted-foreground">Tik op de kaarsjes om ze uit te blazen</p>
      <div className="flex w-full items-center gap-2">
        <label className="flex items-center gap-1 text-sm">Leeftijd
          <input type="number" min={1} max={20} value={leeftijd} onChange={(e) => update({ leeftijd: Number(e.target.value), uit: [] })} className="w-14 rounded-md border bg-background px-1 py-1 text-center" />
        </label>
        <button onClick={() => update({ uit: [] })} aria-label="Kaarsjes opnieuw aansteken" className="rounded-lg bg-muted px-2 py-2"><RotateCcw className="h-4 w-4" /></button>
        <button onClick={vier} className="ml-auto rounded-lg bg-accent px-3 py-2 text-sm font-bold text-accent-foreground active:scale-95">
          <PartyPopper className="mr-1 inline h-4 w-4" />Feest!
        </button>
      </div>
      {feest > 0 && (
        <div key={feest} className="pointer-events-none absolute inset-0">
          {Array.from({ length: 60 }, (_, i) => (
            <span key={i} className="sb-confetti absolute top-0 block h-2.5 w-1.5 rounded-sm"
              style={{ left: `${(i * 37) % 100}%`, background: CONFETTI[i % CONFETTI.length], animationDelay: `${(i % 12) * 0.08}s`, animationDuration: `${2 + (i % 5) * 0.3}s` }} />
          ))}
        </div>
      )}
    </div>
  );
}
