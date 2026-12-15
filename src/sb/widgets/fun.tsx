import { useId, useState } from "react";
import { Minus, PartyPopper, Plus, RotateCcw } from "lucide-react";
import type { WidgetProps } from "../registry";
import { playSound } from "../audio";
import { cn } from "@/lib/utils";
import { useBoard } from "../store";
import { DEFAULT_SCHOOL, findSchool } from "../scholen";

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


// Taart in de kleuren van de school (--primary en --accent), met een cijferkaars per cijfer van de leeftijd.
const mix = (kleur: string, pct: number, met = "white") => `color-mix(in oklab, ${kleur} ${pct}%, ${met})`;

/** Laag van de taart: zijkant met ronding, glazuur met druppels en een bovenvlak (ellips). */
function Laag({ cx, top, bodem, rx, ry, kleur, id, druppels }: { cx: number; top: number; bodem: number; rx: number; ry: number; kleur: string; id: string; druppels: number[] }) {
  const l = cx - rx, r = cx + rx;
  // Onderrand van het glazuur: langs de voorkant van de ellips, met druppels op vaste plekken.
  const punten: string[] = [];
  for (let s = 0; s <= 180; s++) {
    const x = l + (2 * rx * s) / 180;
    const t = (x - cx) / rx;
    let y = top + ry * Math.sqrt(Math.max(0, 1 - t * t)) + 7;
    for (const [i, d] of druppels.entries()) {
      const px = l + 2 * rx * d;
      const lengte = 8 + ((i * 7) % 3) * 6;
      y += lengte * Math.exp(-((x - px) ** 2) / 40);
    }
    punten.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-zij`} x1="0" x2="1">
          <stop offset="0" style={{ stopColor: mix(kleur, 70, "black") }} />
          <stop offset="0.3" style={{ stopColor: kleur }} />
          <stop offset="0.55" style={{ stopColor: mix(kleur, 72) }} />
          <stop offset="0.8" style={{ stopColor: kleur }} />
          <stop offset="1" style={{ stopColor: mix(kleur, 65, "black") }} />
        </linearGradient>
        <linearGradient id={`${id}-glazuur`} x1="0" x2="1">
          <stop offset="0" stopColor="#EADBC8" />
          <stop offset="0.5" stopColor="#FFFCF6" />
          <stop offset="1" stopColor="#E3D2BD" />
        </linearGradient>
      </defs>
      <path d={`M${l} ${top} L${l} ${bodem} A${rx} ${ry} 0 0 0 ${r} ${bodem} L${r} ${top} Z`} fill={`url(#${id}-zij)`} />
      {/* Strepen sprinkels op de zijkant */}
      {Array.from({ length: 9 }, (_, i) => {
        const x = l + 14 + ((2 * rx - 28) * i) / 8;
        const y = (top + bodem) / 2 + 10 + ((i * 13) % 3) * 7;
        return <rect key={i} x={x - 4} y={y} width="8" height="3" rx="1.5" transform={`rotate(${(i * 47) % 70 - 35} ${x} ${y})`} fill={i % 3 === 0 ? "#FFFCF6" : mix(kleur, 45)} opacity="0.9" />;
      })}
      <path d={`M${punten[0]} L${punten.slice(1).join(" L")} L${r} ${top} A${rx} ${ry} 0 0 0 ${l} ${top} Z`} fill={`url(#${id}-glazuur)`} />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill="#FFFDF8" />
      <ellipse cx={cx - rx * 0.25} cy={top - ry * 0.25} rx={rx * 0.5} ry={ry * 0.35} fill="white" opacity="0.7" />
    </g>
  );
}

/** Schoollogo als plaatje op de voorkant van de taart, mee gebogen met de ronding (in smalle stroken). */
function LogoPlaat({ id, src, achter, cx, cy, rx, ry, breed, hoog }: { id: string; src: string; achter: string; cx: number; cy: number; rx: number; ry: number; breed: number; hoog: number }) {
  const n = 36;
  // Plek op de cilinder voor een punt u (afstand vanaf het midden langs de ronding).
  const px = (u: number) => cx + rx * Math.sin(u / rx);
  const py = (u: number, y: number) => y + ry * (Math.cos(u / rx) - 1);
  const rand = Array.from({ length: n + 1 }, (_, k) => -breed / 2 + (breed * k) / n);
  const vorm = `M${rand.map((u) => `${px(u).toFixed(2)} ${py(u, cy - hoog / 2).toFixed(2)}`).join(" L")} L${[...rand].reverse().map((u) => `${px(u).toFixed(2)} ${py(u, cy + hoog / 2).toFixed(2)}`).join(" L")} Z`;
  const l = px(-breed / 2), r = px(breed / 2);
  return (
    <g data-logo="">
      <defs>
        <clipPath id={`${id}-vorm`}><path d={vorm} /></clipPath>
        {rand.slice(0, n).map((u0, k) => <clipPath key={k} id={`${id}-s${k}`}><rect x={cx + u0 - 0.4} y={cy - hoog} width={breed / n + 0.8} height={hoog * 2} /></clipPath>)}
        <linearGradient id={`${id}-licht`} gradientUnits="userSpaceOnUse" x1={l} x2={r}>
          <stop offset="0" stopColor="black" stopOpacity="0.4" /><stop offset="0.3" stopColor="black" stopOpacity="0.05" />
          <stop offset="0.45" stopColor="white" stopOpacity="0.12" /><stop offset="0.7" stopColor="black" stopOpacity="0.05" /><stop offset="1" stopColor="black" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <path d={vorm} style={{ fill: achter }} />
      <g clipPath={`url(#${id}-vorm)`}>
        {rand.slice(0, n).map((u0, k) => {
          const u1 = u0 + breed / n, um = (u0 + u1) / 2;
          const sx = (px(u1) - px(u0)) / (u1 - u0);
          return (
            <g key={k} transform={`translate(${px(u0)} ${py(um, 0)}) scale(${sx} 1) translate(${-(cx + u0)} 0)`}>
              <image href={src} clipPath={`url(#${id}-s${k})`} x={cx - breed / 2 + 4} y={cy - hoog / 2 + 3} width={breed - 8} height={hoog - 6} preserveAspectRatio="xMidYMid meet" />
            </g>
          );
        })}
      </g>
      <path d={vorm} fill={`url(#${id}-licht)`} stroke="#FFFCF6" strokeWidth="2" strokeLinejoin="round" />
    </g>
  );
}

export function Verjaardag({ data, update }: WidgetProps) {
  const id = useId().replace(/:/g, "");
  const instellingen = useBoard((st) => st.settings);
  const schoolId = instellingen.school ?? (instellingen.logo ? "eigen" : DEFAULT_SCHOOL);
  const school = findSchool(schoolId);
  const logo = school ? school.logo : schoolId === "eigen" ? instellingen.logo : null;
  const leeftijd = Math.min(999, Math.max(1, Math.round(Number(data.leeftijd)) || 13));
  const cijfers = String(leeftijd).split("");
  const uit: number[] = Array.isArray(data.uit) ? data.uit : [];
  const [feest, setFeest] = useState(0);
  const [tekst, setTekst] = useState<string | null>(null); // wat de docent aan het typen is
  const zetLeeftijd = (n: number) => update({ leeftijd: Math.min(999, Math.max(1, n)), uit: [] });
  const vier = () => { setFeest((f) => f + 1); playSound("verjaardag", 0.8); };
  const blaas = (i: number) => {
    if (uit.includes(i)) return;
    const nieuw = [...uit, i];
    update({ uit: nieuw });
    if (nieuw.length >= cijfers.length) { setFeest((f) => f + 1); playSound("applaus", 0.8); }
  };
  const fs = cijfers.length === 1 ? 92 : cijfers.length === 2 ? 80 : 58;
  const slot = fs * 0.68;
  const voet = 96; // waar de kaarsen in de bovenste laag steken
  return (
    // Accentkleur van de school zelf (het algemene thema leidt hem soms af van de hoofdkleur).
    <div className="relative flex h-full flex-col overflow-hidden" style={school ? ({ "--accent": school.accent === school.thema ? school.balk : school.accent } as React.CSSProperties) : undefined}>
      <div className="flex shrink-0 flex-col items-center px-4 pt-[clamp(6px,2.5cqh,40px)]">
        <p className="text-[clamp(0.75rem,min(3cqi,4.5cqh),2.2rem)] font-semibold uppercase tracking-[0.2em] text-accent">Gefeliciteerd</p>
        <input value={data.naam ?? ""} onChange={(e) => update({ naam: e.target.value })} placeholder="Naam" aria-label="Naam jarige"
          className="sb-selectable sb-vj-naam w-full min-w-0 bg-transparent text-center font-bold leading-tight tracking-tight text-foreground outline-none placeholder:opacity-35 focus:underline focus:decoration-2 focus:underline-offset-8" />
      </div>
      <div className="relative min-h-0 flex-1">
        <svg viewBox="0 0 300 270" className="absolute inset-0 h-full w-full" role="img" aria-label={`Taart met cijferkaarsen ${leeftijd}`}>
          <defs>
            <radialGradient id={`${id}-gloed`}><stop offset="0" stopColor="#FFD86B" stopOpacity="0.75" /><stop offset="1" stopColor="#FFD86B" stopOpacity="0" /></radialGradient>
            <linearGradient id={`${id}-kaars`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: mix("var(--accent)", 80) }} />
              <stop offset="1" style={{ stopColor: "var(--accent)" }} />
            </linearGradient>
            <linearGradient id={`${id}-bord`} x1="0" x2="1">
              <stop offset="0" stopColor="#CBD2DC" /><stop offset="0.5" stopColor="#F4F6F9" /><stop offset="1" stopColor="#C3CAD5" />
            </linearGradient>
          </defs>
          {/* Bord */}
          <ellipse cx="150" cy="246" rx="138" ry="20" fill="#A9B2C0" />
          <ellipse cx="150" cy="241" rx="138" ry="20" fill={`url(#${id}-bord)`} />
          <Laag id={`${id}-o`} cx={150} top={160} bodem={236} rx={112} ry={20} kleur="var(--primary)" druppels={[0.08, 0.22, 0.37, 0.55, 0.7, 0.86]} />
          {logo && <LogoPlaat id={`${id}-l`} src={logo} achter={school?.balk ?? "var(--primary)"} cx={150} cy={219} rx={112} ry={20} breed={150} hoog={36} />}
          <Laag id={`${id}-b`} cx={150} top={voet} bodem={164} rx={78} ry={14} kleur="var(--accent)" druppels={[0.12, 0.33, 0.52, 0.74, 0.9]} />
          {cijfers.map((c, i) => {
            const x = 150 + (i - (cijfers.length - 1) / 2) * slot;
            const brandt = !uit.includes(i);
            const topY = voet + 6 - fs * 0.72;
            return (
              <g key={i} data-kaars={i}>
                <line x1={x} y1={topY} x2={x} y2={topY - 8} stroke="#3B3B3B" strokeWidth="1.6" strokeLinecap="round" />
                {/* Diepte: dezelfde cijfervorm iets verschoven in een donkerder tint */}
                <text x={x + 2.5} y={voet + 8} textAnchor="middle" fontSize={fs} fontWeight="800" fontFamily="Lexend, sans-serif"
                  style={{ fill: mix("var(--accent)", 60, "black"), stroke: mix("var(--accent)", 60, "black") }} strokeWidth="3">{c}</text>
                <text x={x} y={voet + 6} textAnchor="middle" fontSize={fs} fontWeight="800" fontFamily="Lexend, sans-serif"
                  fill={`url(#${id}-kaars)`} stroke="white" strokeWidth="3" paintOrder="stroke" style={{ filter: "drop-shadow(0 2px 1.5px rgb(0 0 0 / 0.25))" }}>{c}</text>
                {brandt ? (
                  <g data-brandt="" pointerEvents="none">
                    <circle cx={x} cy={topY - 18} r="16" fill={`url(#${id}-gloed)`} className="sb-gloed" />
                    <g className="sb-vlam" style={{ transformOrigin: `${x}px ${topY - 8}px` }}>
                      <path d={`M${x} ${topY - 32} C${x + 6} ${topY - 22} ${x + 8} ${topY - 16} ${x + 6} ${topY - 12} A6.5 6.5 0 0 1 ${x - 6} ${topY - 12} C${x - 8} ${topY - 16} ${x - 5} ${topY - 22} ${x} ${topY - 32}Z`} fill="#F59E0B" />
                      <path d={`M${x} ${topY - 25} C${x + 3} ${topY - 19} ${x + 4} ${topY - 15} ${x + 3} ${topY - 13} A3.2 3.2 0 0 1 ${x - 3} ${topY - 13} C${x - 4} ${topY - 15} ${x - 2} ${topY - 19} ${x} ${topY - 25}Z`} fill="#FFF3B0" />
                    </g>
                  </g>
                ) : (
                  <path className="sb-rook" d={`M${x} ${topY - 9} q-5 -8 1 -15 q5 -7 -1 -15`} stroke="#94a3b8" strokeWidth="2" fill="none" strokeLinecap="round" pointerEvents="none" />
                )}
                {/* Raakvlak: hele kaars plus vlam */}
                <rect data-raak={i} x={x - slot / 2} y={topY - 40} width={slot} height={fs * 0.72 + 46} fill="transparent" className="cursor-pointer"
                  onClick={() => blaas(i)} role="button" aria-label={`Kaars ${c} ${brandt ? "uitblazen" : "is uit"}`} />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="flex shrink-0 items-center gap-2 px-3 pb-3 text-[clamp(0.8rem,2.4cqmin,1.4rem)]">
        <div className="flex items-center rounded-full bg-muted">
          <button onClick={() => zetLeeftijd(leeftijd - 1)} disabled={leeftijd <= 1} aria-label="Jonger" className="px-3 py-2 disabled:opacity-40"><Minus className="h-4 w-4" /></button>
          <input inputMode="numeric" aria-label="Leeftijd" value={tekst ?? String(leeftijd)}
            onFocus={(e) => { setTekst(String(leeftijd)); e.currentTarget.select(); }}
            onChange={(e) => { const t = e.target.value.replace(/\D/g, "").slice(0, 3); setTekst(t); if (Number(t) >= 1) zetLeeftijd(Number(t)); }}
            onBlur={() => setTekst(null)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className="sb-selectable h-10 w-[3.6ch] bg-transparent text-center font-semibold tabular-nums outline-none" />
          <button onClick={() => zetLeeftijd(leeftijd + 1)} disabled={leeftijd >= 999} aria-label="Ouder" className="px-3 py-2 disabled:opacity-40"><Plus className="h-4 w-4" /></button>
        </div>
        <button onClick={() => update({ uit: [] })} aria-label="Kaarsen opnieuw aansteken" title="Opnieuw aansteken" className="rounded-full bg-muted p-2.5"><RotateCcw className="h-4 w-4" /></button>
        <span className="hidden flex-1 text-center text-muted-foreground @[30rem]:block">Tik op een vlam om hem uit te blazen</span>
        <button onClick={vier} className="ml-auto rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground active:scale-95">
          <PartyPopper className="mr-1.5 inline h-4 w-4" />Feest
        </button>
      </div>
      {feest > 0 && (
        <div key={feest} className="pointer-events-none absolute inset-0">
          {Array.from({ length: 70 }, (_, i) => (
            <span key={i} className="sb-confetti absolute top-0 block h-2.5 w-1.5 rounded-sm"
              style={{ left: `${(i * 37) % 100}%`, background: ["var(--primary)", "var(--accent)", "#F5B82E", "#FFFFFF"][i % 4], boxShadow: "0 0 0 0.5px rgb(0 0 0 / 0.08)", animationDelay: `${(i % 12) * 0.08}s`, animationDuration: `${2 + (i % 5) * 0.3}s` }} />
          ))}
        </div>
      )}
    </div>
  );
}
