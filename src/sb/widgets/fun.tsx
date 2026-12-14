import { useState } from "react";
import { Minus, PartyPopper, Plus, RotateCcw } from "lucide-react";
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
  const leeftijd = Math.min(20, Math.max(1, Math.round(Number(data.leeftijd)) || 13));
  const uit: number[] = Array.isArray(data.uit) ? data.uit : [];
  const [feest, setFeest] = useState(0);
  // Eén kaarsje per jaar (max 20); boven de 10 in twee rijen, achterste rij iets hoger.
  const kaarsen = leeftijd;
  const voor = Math.min(kaarsen, 10);
  const achter = kaarsen - voor;
  const zetLeeftijd = (n: number) => update({ leeftijd: Math.min(20, Math.max(1, n)), uit: [] });
  const vier = () => { setFeest((f) => f + 1); playSound("verjaardag", 0.8); };
  const blaas = (i: number) => {
    if (uit.includes(i)) return;
    const nieuw = [...uit, i];
    update({ uit: nieuw });
    if (nieuw.length === kaarsen) { setFeest((f) => f + 1); playSound("applaus", 0.8); }
  };
  const posities = (n: number, start: number, breed: number) =>
    Array.from({ length: n }, (_, i) => (n === 1 ? start + breed / 2 : start + (breed / (n - 1)) * i));
  const lijst = [
    ...posities(achter, 56, 108).map((x, j) => ({ i: voor + j, x, y: 30 })),
    ...posities(voor, 50, 120).map((x, j) => ({ i: j, x, y: 44 })),
  ];
  // Ruimte tussen kaarsjes per rij (viewBox-eenheden), voor zo breed mogelijke raakvlakken.
  const breedA = achter > 1 ? 108 / (achter - 1) : 18;
  const breedV = voor > 1 ? 120 / (voor - 1) : 18;
  return (
    <div className="relative flex h-full flex-col items-center gap-2 overflow-hidden p-3">
      <input className="sb-selectable w-full shrink-0 rounded-lg border bg-background px-2 py-1 text-center text-[clamp(1rem,6cqw,2.6rem)] font-black text-accent outline-none focus:ring-2 focus:ring-ring"
        value={data.naam ?? ""} onChange={(e) => update({ naam: e.target.value })} placeholder="Naam van de jarige" aria-label="Naam jarige" />
      <div className="relative min-h-0 w-full flex-1">
        <svg viewBox="0 4 220 166" className="absolute inset-0 h-full w-full" role="img" aria-label={`Taart met ${kaarsen} kaarsjes, ${kaarsen - uit.length} branden nog`}>
          <ellipse cx="110" cy="160" rx="100" ry="8" fill="currentColor" opacity="0.1" />
          <rect x="30" y="100" width="160" height="58" rx="10" fill="#F6C6D8" />
          <path d="M30 112 q20 14 40 0 t40 0 t40 0 t40 0 v-6 a10 10 0 0 0 -10 -6 h-140 a10 10 0 0 0 -10 6z" fill="#FFF4F8" />
          {lijst.map(({ i, x, y }) => (
            <g key={i} pointerEvents="none" data-kaars={i}>
              <rect x={x - 2.5} y={y} width="5" height={74 - y} rx="2" fill={CONFETTI[i % CONFETTI.length]} />
              {!uit.includes(i) ? (
                <g className="sb-flame" data-brandt="" style={{ transformOrigin: `${x}px ${y - 2}px` }}>
                  <ellipse cx={x} cy={y - 9} rx="5.5" ry="9" fill="#F08A24" opacity="0.35" />
                  <ellipse cx={x} cy={y - 8} rx="3" ry="6.5" fill="#FFD23F" />
                </g>
              ) : <path d={`M${x} ${y - 2} q-4 -8 1 -14 q4 -6 -1 -12`} stroke="#94a3b8" strokeWidth="1.5" fill="none" opacity="0.7" />}
            </g>
          ))}
          <rect x="45" y="70" width="130" height="36" rx="8" fill="#EE257D" />
          <path d="M45 80 q16 10 32 0 t32 0 t33 0 t33 0 v-2 a8 8 0 0 0 -8 -8 h-114 a8 8 0 0 0 -8 8z" fill="#FFF4F8" />
          {[50, 80, 110, 140, 170].map((x) => <circle key={x} cx={x} cy={135} r="4" fill="#00447C" />)}
          {/* Raakvlakken in een eigen laag bovenop: achterste rij alleen boven de voorste vlammen, niets overlapt. */}
          {lijst.map(({ i, x, y }) => {
            const half = Math.min(9, (y < 40 ? breedA : breedV) / 2);
            return <rect key={i} data-raak={i} onClick={() => blaas(i)} className="cursor-pointer" x={x - half} y={y < 40 ? 4 : 24} width={half * 2} height={y < 40 ? 20 : 50} fill="transparent" />;
          })}
        </svg>
      </div>
      <p className="shrink-0 text-[clamp(0.75rem,2.6cqmin,1.4rem)] text-muted-foreground">Tik op de kaarsjes om ze uit te blazen</p>
      <div className="flex w-full shrink-0 items-center gap-2">
        <span className="text-[clamp(0.8rem,2.6cqmin,1.4rem)]">Leeftijd</span>
        <div className="flex items-center rounded-lg bg-muted">
          <button onClick={() => zetLeeftijd(leeftijd - 1)} disabled={leeftijd <= 1} aria-label="Jonger" className="px-2.5 py-1.5 disabled:opacity-40"><Minus className="h-4 w-4" /></button>
          <span className="min-w-[2ch] text-center text-[clamp(1rem,3cqmin,1.6rem)] font-bold tabular-nums" aria-live="polite" aria-label={`Leeftijd ${leeftijd}`}>{leeftijd}</span>
          <button onClick={() => zetLeeftijd(leeftijd + 1)} disabled={leeftijd >= 20} aria-label="Ouder" className="px-2.5 py-1.5 disabled:opacity-40"><Plus className="h-4 w-4" /></button>
        </div>
        <button onClick={() => update({ uit: [] })} aria-label="Kaarsjes opnieuw aansteken" title="Opnieuw aansteken" className="rounded-lg bg-muted px-2 py-2"><RotateCcw className="h-4 w-4" /></button>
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
