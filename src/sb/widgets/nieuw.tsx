import { useRef, useState } from "react";
import { Minus, Plus, RotateCcw, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { WidgetProps } from "../registry";
import { useNow } from "../hooks";
import { InstelGroep, Keuze } from "../instellen";
import { VAKANTIE_BRON, dag, dagenTot, schooldagenTot, volgendeVakantie } from "../vakanties";
import { playSound } from "../audio";

const CONFETTI = ["#EE257D", "#00447C", "#F08A24", "#22A06B", "#7C5CFF", "#E5B800"];
const datumNL = (d: Date) => d.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/* ---------------- Aftellen naar een datum ---------------- */
export function Aftellen({ data }: WidgetProps) {
  const nu = new Date(useNow(60000));
  const vak = data.modus === "eigen" ? null : volgendeVakantie(nu);
  const eigen = data.modus === "eigen" && typeof data.datum === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data.datum) ? dag(data.datum) : null;
  const doel = eigen ?? (vak ? dag(vak.van) : null);
  const naam = data.modus === "eigen" ? (String(data.naam ?? "").trim() || "Doel") : vak?.naam ?? "Vakantie";
  if (data.modus === "eigen" && !eigen) return <p className="flex h-full items-center justify-center p-4 text-center text-muted-foreground">Kies een datum via het tandwiel.</p>;
  if (!doel) return <p className="flex h-full items-center justify-center p-4 text-center text-muted-foreground">Geen vakantiedata meer bekend. Kies een eigen datum via het tandwiel.</p>;
  const dagen = dagenTot(nu, doel);
  const schooldagen = schooldagenTot(nu, doel);
  const bezig = vak?.bezig && data.modus !== "eigen";
  return (
    <div className="flex h-full flex-col items-center justify-center gap-[2cqh] p-3 text-center">
      <p className="text-[clamp(1rem,min(7cqw,9cqh),3.5rem)] font-bold text-primary">{naam}</p>
      {bezig ? (
        <p className="text-[clamp(1.6rem,min(12cqw,16cqh),7rem)] font-black leading-none">Fijne vakantie! 🎉</p>
      ) : dagen < 0 ? (
        <p className="text-[clamp(1.2rem,min(8cqw,12cqh),5rem)] font-black">Deze datum is voorbij</p>
      ) : (
        <>
          <p className="leading-none"><span className="text-[clamp(3rem,min(30cqw,38cqh),18rem)] font-black tabular-nums">{dagen === 0 ? "Vandaag!" : dagen}</span>{dagen > 0 && <span className="ml-2 text-[clamp(1rem,min(6cqw,8cqh),3rem)] font-semibold text-muted-foreground">{dagen === 1 ? "dag" : "dagen"}</span>}</p>
          {dagen > 0 && <p className="text-[clamp(0.9rem,min(4.5cqw,6cqh),2rem)] font-semibold">waarvan {schooldagen} {schooldagen === 1 ? "schooldag" : "schooldagen"}</p>}
        </>
      )}
      <p className="text-[clamp(0.75rem,min(3.4cqw,4.5cqh),1.4rem)] text-muted-foreground">{bezig && vak ? `t/m ${datumNL(dag(vak.tot))}` : `vanaf ${datumNL(doel)}`}</p>
    </div>
  );
}

export function AftellenSettings({ data, update }: WidgetProps) {
  const modus = data.modus === "eigen" ? "eigen" : "vakantie";
  return (
    <>
      <InstelGroep titel="Aftellen naar">
        <Keuze value={modus} opties={[["vakantie", "Volgende vakantie"], ["eigen", "Eigen datum"]] as const} onChange={(v) => update({ modus: v })} />
      </InstelGroep>
      {modus === "eigen" ? (
        <InstelGroep titel="Eigen datum">
          <input aria-label="Naam" placeholder="Bijv. Toetsweek, Inleveren werkstuk" maxLength={40} value={data.naam ?? ""} onChange={(e) => update({ naam: e.target.value })} className="sb-selectable h-11 w-full rounded-lg border bg-background px-3" />
          <input aria-label="Datum" type="date" value={data.datum ?? ""} onChange={(e) => update({ datum: e.target.value })} className="sb-selectable h-11 w-full rounded-lg border bg-background px-3" />
        </InstelGroep>
      ) : (
        <p className="text-sm text-muted-foreground">Schoolvakanties regio Midden (heel Zuid-Holland), volgens <a className="underline" href={VAKANTIE_BRON} target="_blank" rel="noopener noreferrer">rijksoverheid.nl</a>. Herfst- en voorjaarsvakantie zijn adviesdata: controleer de schoolgids. Schooldagen tellen ma t/m vr buiten vakanties; studiedagen en feestdagen tellen nog mee.</p>
      )}
    </>
  );
}

/* ---------------- Klasdoel-pot ---------------- */
const KNIKKERS = ["#EE257D", "#F08A24", "#22A06B", "#7C5CFF", "#0EA5E9", "#E5B800"];
export function KlasdoelPot({ data, update }: WidgetProps) {
  const doel = Math.max(5, Math.min(60, Number(data.doel) || 20));
  const aantal = Math.max(0, Math.min(doel, Number(data.aantal) || 0));
  const [feest, setFeest] = useState(0);
  const vol = aantal >= doel;
  const zet = (n: number) => {
    const next = Math.max(0, Math.min(doel, n));
    update({ aantal: next });
    if (next >= doel && aantal < doel) { setFeest((f) => f + 1); playSound("applaus", 0.8); }
  };
  // knikkers in rijen van onder naar boven
  const perRij = doel <= 12 ? 4 : doel <= 30 ? 6 : 8;
  const rijen = Math.ceil(doel / perRij);
  const r = 100 / perRij / 2 - 1.2;
  return (
    <div className="relative flex h-full flex-col items-center gap-2 overflow-hidden p-3">
      <p className="text-center text-[clamp(0.9rem,min(5cqw,6cqh),2.2rem)] font-bold">{String(data.beloning ?? "").trim() ? <>Doel: {data.beloning}</> : "Klasdoel"}</p>
      <svg viewBox={`-6 -14 112 ${rijen * (r * 2 + 1.2) + 26}`} className="min-h-0 w-full flex-1" role="img" aria-label={`${aantal} van ${doel} knikkers`}>
        <path d={`M2 -8 Q0 -8 0 0 L0 ${rijen * (r * 2 + 1.2) + 4} Q0 ${rijen * (r * 2 + 1.2) + 10} 8 ${rijen * (r * 2 + 1.2) + 10} L92 ${rijen * (r * 2 + 1.2) + 10} Q100 ${rijen * (r * 2 + 1.2) + 10} 100 ${rijen * (r * 2 + 1.2) + 4} L100 0 Q100 -8 98 -8`} fill="color-mix(in oklab, var(--primary) 6%, transparent)" stroke="var(--border)" strokeWidth="2" />
        {Array.from({ length: aantal }, (_, i) => {
          const rij = Math.floor(i / perRij), kol = i % perRij;
          const cx = (kol + 0.5) * (100 / perRij) + (rij % 2 ? 1.5 : -1.5);
          const cy = rijen * (r * 2 + 1.2) + 4 - (rij + 0.5) * (r * 2 + 1.2);
          return <circle key={i} cx={cx} cy={cy} r={r} fill={KNIKKERS[i % KNIKKERS.length]} className={i === aantal - 1 ? "sb-pop" : undefined} />;
        })}
      </svg>
      <p className="text-[clamp(1rem,min(6cqw,7cqh),2.6rem)] font-black tabular-nums">{vol ? "Vol! 🎉" : `${aantal} / ${doel}`}</p>
      <div className="flex gap-2">
        <Button variant="secondary" className="h-12 w-12" aria-label="Knikker eruit" disabled={!aantal} onClick={() => zet(aantal - 1)}><Minus /></Button>
        <Button className="h-12 px-6 text-base" disabled={vol} onClick={() => zet(aantal + 1)}><Plus />Knikker</Button>
        <Button variant="ghost" className="h-12 w-12" aria-label="Pot leegmaken" onClick={() => zet(0)}><RotateCcw /></Button>
        {vol && <Button variant="secondary" className="h-12 w-12" aria-label="Feest" onClick={() => { setFeest((f) => f + 1); playSound("applaus", 0.8); }}><PartyPopper /></Button>}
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

export function KlasdoelSettings({ data, update }: WidgetProps) {
  const doel = Math.max(5, Math.min(60, Number(data.doel) || 20));
  return (
    <>
      <InstelGroep titel="Hoeveel knikkers tot de beloning?">
        <Keuze value={doel} opties={[[10, "10"], [20, "20"], [30, "30"], [50, "50"]] as const} onChange={(v) => update({ doel: v, aantal: Math.min(Number(data.aantal) || 0, v) })} />
      </InstelGroep>
      <InstelGroep titel="Beloning">
        <input aria-label="Beloning" placeholder="Bijv. 10 minuten eerder pauze, quiz-les" maxLength={60} value={data.beloning ?? ""} onChange={(e) => update({ beloning: e.target.value })} className="sb-selectable h-11 w-full rounded-lg border bg-background px-3" />
      </InstelGroep>
    </>
  );
}

/* ---------------- Meetgereedschap: gradenboog en liniaal ---------------- */
export function Meten({ data, update }: WidgetProps) {
  const vorm = data.vorm === "liniaal" ? "liniaal" : "gradenboog";
  return (
    <div className="flex h-full flex-col">
      <div className="mx-auto mt-2 flex shrink-0 rounded-full bg-muted p-0.5 text-sm font-semibold">
        {([["gradenboog", "Gradenboog"], ["liniaal", "Liniaal"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => update({ vorm: k })} aria-pressed={vorm === k}
            className={cn("rounded-full px-4 py-1 transition", vorm === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{l}</button>
        ))}
      </div>
      <div className="relative min-h-0 flex-1">{vorm === "gradenboog" ? <Gradenboog data={data} update={update} /> : <Liniaal data={data} update={update} />}</div>
    </div>
  );
}

function svgPunt(svg: SVGSVGElement, e: React.PointerEvent) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 };
  const q = p.matrixTransform(m.inverse()); return { x: q.x, y: q.y };
}

function Gradenboog({ data, update }: Pick<WidgetProps, "data" | "update">) {
  const hoek = Math.max(0, Math.min(180, Number(data.hoek ?? 60)));
  const ref = useRef<SVGSVGElement>(null);
  const [slepen, setSlepen] = useState(false);
  const zet = (e: React.PointerEvent) => {
    if (!ref.current) return;
    const { x, y } = svgPunt(ref.current, e);
    const a = Math.atan2(100 - y, x - 100) * 180 / Math.PI;
    update({ hoek: Math.round(Math.max(0, Math.min(180, a < -90 ? 180 : a))) });
  };
  const rad = (d: number) => d * Math.PI / 180;
  const arm = { x: 100 + 92 * Math.cos(rad(hoek)), y: 100 - 92 * Math.sin(rad(hoek)) };
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 p-2">
      <svg ref={ref} viewBox="0 0 200 112" className="min-h-0 w-full flex-1 touch-none select-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setSlepen(true); zet(e); }}
        onPointerMove={(e) => slepen && zet(e)} onPointerUp={() => setSlepen(false)} onPointerCancel={() => setSlepen(false)}
        role="slider" aria-label="Hoek" aria-valuemin={0} aria-valuemax={180} aria-valuenow={hoek} tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowUp") update({ hoek: Math.min(180, hoek + 1) }); if (e.key === "ArrowLeft" || e.key === "ArrowDown") update({ hoek: Math.max(0, hoek - 1) }); }}>
        <path d="M6 100 A94 94 0 0 1 194 100 Z" fill="color-mix(in oklab, var(--primary) 8%, var(--card))" stroke="var(--primary)" strokeWidth="1" />
        {Array.from({ length: 181 }, (_, d) => {
          const l = d % 10 === 0 ? 10 : d % 5 === 0 ? 6 : 3;
          const c = Math.cos(rad(d)), s = Math.sin(rad(d));
          return <line key={d} x1={100 + 94 * c} y1={100 - 94 * s} x2={100 + (94 - l) * c} y2={100 - (94 - l) * s} stroke="var(--foreground)" strokeWidth={d % 10 ? 0.35 : 0.6} />;
        })}
        {Array.from({ length: 19 }, (_, i) => i * 10).map((d) => (
          <text key={d} x={100 + 78 * Math.cos(rad(d))} y={100 - 78 * Math.sin(rad(d)) + 2} fontSize="5.5" textAnchor="middle" fill="var(--foreground)">{d}</text>
        ))}
        <path d={`M${100 + 30} 100 A30 30 0 0 0 ${100 + 30 * Math.cos(rad(hoek))} ${100 - 30 * Math.sin(rad(hoek))}`} fill="none" stroke="var(--accent)" strokeWidth="2" />
        <line x1="100" y1="100" x2="196" y2="100" stroke="var(--primary)" strokeWidth="1.6" />
        <line x1="100" y1="100" x2={arm.x} y2={arm.y} stroke="var(--accent)" strokeWidth="2" />
        <circle cx={arm.x} cy={arm.y} r="5" fill="var(--accent)" className="cursor-grab" />
        <circle cx="100" cy="100" r="2" fill="var(--foreground)" />
      </svg>
      <p className="text-[clamp(1.4rem,min(10cqw,12cqh),5rem)] font-black tabular-nums">{hoek}°</p>
      <p className="text-xs text-muted-foreground">Sleep de arm of gebruik de pijltjestoetsen.</p>
    </div>
  );
}

function Liniaal({ data, update }: Pick<WidgetProps, "data" | "update">) {
  const lengte = 20; // eenheden
  const a = Math.max(0, Math.min(lengte, Number(data.a ?? 2)));
  const b = Math.max(0, Math.min(lengte, Number(data.b ?? 9.5)));
  const ref = useRef<SVGSVGElement>(null);
  const [pak, setPak] = useState<"a" | "b" | null>(null);
  const x = (v: number) => 5 + v * 9.5;
  const zet = (e: React.PointerEvent, welke: "a" | "b") => {
    if (!ref.current) return;
    const { x: px } = svgPunt(ref.current, e);
    update({ [welke]: Math.round(Math.max(0, Math.min(lengte, (px - 5) / 9.5)) * 10) / 10 });
  };
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 p-2">
      <svg ref={ref} viewBox="0 0 200 60" className="min-h-0 w-full flex-1 touch-none select-none"
        onPointerMove={(e) => pak && zet(e, pak)} onPointerUp={() => setPak(null)} onPointerCancel={() => setPak(null)}>
        <rect x="1" y="14" width="198" height="34" rx="2" fill="color-mix(in oklab, #E5B800 22%, var(--card))" stroke="var(--border)" />
        {Array.from({ length: lengte * 10 + 1 }, (_, i) => {
          const l = i % 10 === 0 ? 10 : i % 5 === 0 ? 7 : 4;
          return <line key={i} x1={x(i / 10)} y1="14" x2={x(i / 10)} y2={14 + l} stroke="var(--foreground)" strokeWidth={i % 10 ? 0.3 : 0.6} />;
        })}
        {Array.from({ length: lengte + 1 }, (_, i) => <text key={i} x={x(i)} y="31" fontSize="5" textAnchor="middle" fill="var(--foreground)">{i}</text>)}
        <rect x={Math.min(x(a), x(b))} y="36" width={Math.abs(x(b) - x(a))} height="5" fill="var(--accent)" opacity=".5" />
        {(["a", "b"] as const).map((k) => {
          const v = k === "a" ? a : b;
          return <g key={k} className="cursor-ew-resize" onPointerDown={(e) => { (e.currentTarget as Element).setPointerCapture?.(e.pointerId); setPak(k); }}>
            <line x1={x(v)} y1="8" x2={x(v)} y2="52" stroke="var(--accent)" strokeWidth="1.4" />
            <circle cx={x(v)} cy="8" r="5" fill="var(--accent)" />
            <rect x={x(v) - 7} y="2" width="14" height="54" fill="transparent" />
          </g>;
        })}
      </svg>
      <p className="text-[clamp(1.4rem,min(9cqw,12cqh),5rem)] font-black tabular-nums">{Math.abs(b - a).toLocaleString("nl-NL", { maximumFractionDigits: 1 })} eenheden</p>
      <p className="text-xs text-muted-foreground">Sleep de bolletjes. Op het scherm is 1 eenheid geen echte centimeter.</p>
    </div>
  );
}
