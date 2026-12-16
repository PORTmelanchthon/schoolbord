import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Flag } from "lucide-react";
import { InstelGroep, Keuze } from "../instellen";
import type { WidgetProps } from "../registry";
import { beep, fmtMs, useNow } from "../hooks";
import { cn } from "@/lib/utils";
import { datumTekst, tijdInWoorden, wijzerHoeken } from "../klok";
import { Button } from "@/components/ui/button";

const btn =
  "rounded-lg px-3 py-2 text-sm font-semibold transition active:scale-95 bg-muted text-foreground hover:bg-muted/70";

/* ---------------- Timer ---------------- */
export function Timer({ data, update }: WidgetProps) {
  const now = useNow(200, data.running);
  const left = data.running ? Math.max(0, data.endAt - now) : data.remaining;
  const fired = useRef(false);

  useEffect(() => {
    if (data.running && left <= 0 && !fired.current) {
      fired.current = true;
      beep(3);
      update({ running: false, paused: false, remaining: 0, endAt: null, done: true });
    }
    if (left > 0) fired.current = false;
  }, [left, data.running, update]);

  const MAX = 99 * 60000 + 59000;
  const add = (ms: number) => {
    if (data.running) {
      const cur = Math.max(0, data.endAt - Date.now());
      const next = Math.min(MAX, Math.max(0, cur + ms));
      update({ endAt: Date.now() + next, done: false });
    } else update({ remaining: Math.min(MAX, Math.max(0, data.remaining + ms)), done: false });
  };
  const totalS = Math.ceil(left / 1000);
  const mm = String(Math.floor(totalS / 60)).padStart(2, "0");
  const ss = String(totalS % 60).padStart(2, "0");
  const digits = [mm[0], mm[1], ss[0], ss[1]];
  const steps = [600000, 60000, 10000, 1000];
  const step = "sb-timer-step w-full rounded-lg bg-muted py-0 font-bold leading-none hover:bg-muted/70 active:scale-95";

  const total = Math.max(data.laatst || 0, left, 1);
  const frac = Math.min(1, left / total);
  const urgent = data.running && left <= 60000;
  const pulse = data.running && left <= 10000;
  const tone = data.done || pulse ? "var(--destructive)" : urgent ? "var(--warning)" : "var(--primary)";
  const presets = [3, 5, 10, 15];
  /** Tijdens lopen en pauze: alleen Pauze/Hervat en Reset. */
  const busy = !!data.running || !!data.paused;
  const spatie = (e: React.KeyboardEvent) => {
    if (e.code !== "Space" || e.target !== e.currentTarget) return;
    e.preventDefault();
    if (data.running) update({ running: false, paused: true, remaining: Math.max(0, data.endAt - Date.now()), endAt: null });
    else if (data.remaining > 0) update({ running: true, paused: false, endAt: Date.now() + data.remaining, laatst: data.paused ? data.laatst : data.remaining, done: false });
  };

  if (data.schijf) {
    const a = frac * 2 * Math.PI;
    const x = 100 + 88 * Math.sin(a), y = 100 - 88 * Math.cos(a);
    const path = frac >= 0.9999 ? "" : `M100 100 L100 12 A88 88 0 ${frac > 0.5 ? 1 : 0} 1 ${x} ${y} Z`;
    return (
      <div tabIndex={0} onKeyDown={spatie} className={cn("flex h-full flex-col items-center justify-center gap-2 p-3 text-center outline-none", data.done && "sb-flash rounded-b-xl")}>
        <svg viewBox="0 0 200 200" className="min-h-0 w-full flex-1">
          <circle cx="100" cy="100" r="96" fill="var(--card)" stroke="var(--border)" strokeWidth="4" />
          {frac >= 0.9999 ? <circle cx="100" cy="100" r="88" fill={tone} /> : frac > 0 && <path d={path} fill={tone} style={{ transition: "d 0.2s linear" }} />}
          {Array.from({ length: 12 }).map((_, i) => <line key={i} x1="100" y1="6" x2="100" y2="14" stroke="var(--foreground)" strokeWidth="3" transform={`rotate(${i * 30} 100 100)`} />)}
          <circle cx="100" cy="100" r="34" fill="var(--card)" />
          <text x="100" y="110" textAnchor="middle" fontSize="28" fontWeight="700" fill="var(--foreground)" className="tabular-nums">{mm}:{ss}</text>
        </svg>
        <TimerControls data={data} update={update} presets={presets} add={add} />
      </div>
    );
  }

  return (
    <div tabIndex={0} onKeyDown={spatie} className={cn("flex h-full flex-col items-center gap-1.5 p-2 text-center outline-none", pulse && "animate-pulse", data.done && "sb-flash rounded-b-xl")}>
      {/* Cijfervlak is zijn eigen container: de cijfers vullen wat over is, de knoppen eronder blijven altijd zichtbaar. */}
      <div className="sb-timer-vlak flex min-h-0 w-full flex-1 items-center justify-center [container-type:size]" style={{ color: tone }}>
        <div className="flex items-center" style={{ ["--d" as string]: "min(58cqh, 21cqw)", gap: "calc(var(--d) * 0.04)" }}>
          {digits.map((d, i) => (
            <div key={i} className="flex items-center" style={{ gap: "calc(var(--d) * 0.04)" }}>
              {i === 2 && <span className="font-mono font-bold leading-none" style={{ fontSize: "var(--d)", marginInline: "calc(var(--d) * -0.08)" }}>:</span>}
              <div className="flex flex-col items-center" style={{ width: "calc(var(--d) * 0.62)", gap: "calc(var(--d) * 0.05)" }}>
                <button className={cn(step, busy && "invisible")} style={{ height: "calc(var(--d) * 0.3)", fontSize: "calc(var(--d) * 0.24)" }} aria-hidden={busy} tabIndex={busy ? -1 : 0} aria-label="Plus" onClick={() => add(steps[i]!)}>+</button>
                <span className="font-mono font-bold leading-none tabular-nums" style={{ fontSize: "var(--d)" }}>{d}</span>
                <button className={cn(step, busy && "invisible")} style={{ height: "calc(var(--d) * 0.3)", fontSize: "calc(var(--d) * 0.24)" }} aria-hidden={busy} tabIndex={busy ? -1 : 0} aria-label="Min" onClick={() => add(-steps[i]!)}>−</button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="h-2 w-full max-w-sm shrink-0 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full transition-all duration-200" style={{ width: `${frac * 100}%`, background: tone }} />
      </div>
      <TimerControls data={data} update={update} presets={presets} add={add} />
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function TimerControls({ data, update, presets }: { data: any; update: WidgetProps["update"]; presets: number[]; add: (ms: number) => void }) {
  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      {!data.running && !data.paused && (
        <div className="sb-timer-presets flex flex-nowrap justify-center gap-1">
          {presets.map((m) => (
            <button key={m} className="whitespace-nowrap rounded-full bg-muted px-2 py-1 text-xs font-semibold hover:bg-primary hover:text-primary-foreground"
              onClick={() => update({ remaining: m * 60000, laatst: m * 60000, done: false })}>{m} min</button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        {data.running ? (
          <button
            className={cn(btn, "bg-warning text-warning-foreground hover:bg-warning/90")}
            onClick={() => update({ running: false, paused: true, remaining: Math.max(0, data.endAt - Date.now()), endAt: null })}
          >
            <Pause className="mr-1 inline h-4 w-4" /> Pauze
          </button>
        ) : (
          <button
            className={cn(btn, "bg-primary text-primary-foreground hover:bg-primary/90")}
            disabled={data.remaining <= 0}
            onClick={() =>
              update(data.paused
                ? { running: true, paused: false, endAt: Date.now() + data.remaining, done: false }
                : { running: true, endAt: Date.now() + data.remaining, laatst: data.remaining, done: false })
            }
          >
            <Play className="mr-1 inline h-4 w-4" /> {data.paused ? "Hervat" : "Start"}
          </button>
        )}
        <button
          className={btn}
          onClick={() =>
            update({
              running: false,
              paused: false,
              endAt: null,
              done: false,
              remaining: !data.running && data.remaining === data.laatst ? 0 : (data.laatst ?? 0),
            })
          }
        >
          <RotateCcw className="mr-1 inline h-4 w-4" /> Reset
        </button>
      </div>
    </div>
  );
}

export function TimerSettings({ data, update }: WidgetProps) {
  return (
    <InstelGroep titel="Weergave">
      <Keuze value={!!data.schijf} opties={[[false, "Cijfers"], [true, "Schijf"]] as const} onChange={(v) => update({ schijf: v })} />
    </InstelGroep>
  );
}

/* ---------------- Notities ---------------- */
const NOTE_COLORS: Record<string, string> = {
  geel: "sb-note-geel",
  wit: "sb-note-wit",
  blauw: "sb-note-blauw",
  magenta: "sb-note-magenta",
  doorzichtig: "bg-transparent",
};
const ALIGN = [["left", "Links", "⇤"], ["center", "Midden", "↔"], ["right", "Rechts", "⇥"]] as const;
export function Notities({ data, update }: WidgetProps) {
  const size = typeof data.fontSize === "number" ? data.fontSize : 28;
  const align = data.align ?? "center";
  const knop = "flex h-10 min-w-10 items-center justify-center rounded-lg px-2 text-base hover:bg-muted";
  const aan = "bg-primary text-primary-foreground hover:bg-primary";
  return (
    <div className={cn("sb-tekst relative flex h-full flex-col rounded-xl", NOTE_COLORS[data.color] ?? NOTE_COLORS["geel"])}>
      <textarea
        value={data.text ?? ""}
        onChange={(e) => update({ text: e.target.value })}
        placeholder="Typ hier…"
        aria-label="Tekst"
        className="sb-selectable flex-1 resize-none bg-transparent p-4 pb-16 leading-snug outline-none placeholder:text-foreground/40"
        style={{ fontSize: `clamp(14px,${size / 8}cqi,${size * 2}px)`, textAlign: align, fontWeight: data.vet ? 700 : 400, fontStyle: data.cursief ? "italic" : "normal", textDecoration: data.onderstreept ? "underline" : "none" }}
      />
      <div role="toolbar" aria-label="Opmaak" onPointerDown={(e) => e.preventDefault()}
        className="sb-tekst-balk absolute bottom-2 left-1/2 z-20 flex max-w-[calc(100%-16px)] -translate-x-1/2 items-center gap-0.5 overflow-x-auto rounded-xl border bg-popover p-1 text-popover-foreground shadow-xl">
        <button className={knop} aria-label="Kleiner" onClick={() => update({ fontSize: Math.max(12, size - 4) })}>A−</button>
        <span className="min-w-8 text-center text-sm tabular-nums">{size}</span>
        <button className={knop} aria-label="Groter" onClick={() => update({ fontSize: Math.min(120, size + 4) })}>A+</button>
        <span className="mx-1 h-6 w-px bg-border" />
        <button className={cn(knop, "font-bold", data.vet && aan)} aria-pressed={!!data.vet} aria-label="Vet" onClick={() => update({ vet: !data.vet })}>B</button>
        <button className={cn(knop, "italic", data.cursief && aan)} aria-pressed={!!data.cursief} aria-label="Cursief" onClick={() => update({ cursief: !data.cursief })}>I</button>
        <button className={cn(knop, "underline", data.onderstreept && aan)} aria-pressed={!!data.onderstreept} aria-label="Onderstreept" onClick={() => update({ onderstreept: !data.onderstreept })}>U</button>
        <span className="mx-1 h-6 w-px bg-border" />
        {ALIGN.map(([v, l, i]) => <button key={v} className={cn(knop, align === v && aan)} aria-label={`Uitlijnen ${l}`} onClick={() => update({ align: v })}>{i}</button>)}
        <span className="mx-1 h-6 w-px bg-border" />
        {Object.keys(NOTE_COLORS).map((c) => (
          <button key={c} aria-label={`Achtergrond ${c}`} onClick={() => update({ color: c })}
            className={cn("mx-0.5 h-7 w-7 shrink-0 rounded-full border-2", NOTE_COLORS[c], c === "doorzichtig" && "bg-[repeating-conic-gradient(var(--muted)_0_25%,var(--card)_0_50%)] bg-[length:10px_10px]", data.color === c ? "border-foreground" : "border-foreground/20")} />
        ))}
        <span className="mx-1 h-6 w-px bg-border" />
        <button className={knop} aria-label="Wissen" onClick={() => update({ text: "" })}>Wis</button>
      </div>
    </div>
  );
}

/* ---------------- Stoplicht ---------------- */
const LIGHTS = [
  { key: "rood", cls: "sb-light-rood" },
  { key: "oranje", cls: "sb-light-oranje" },
  { key: "groen", cls: "sb-light-groen" },
] as const;
const LAMP_SVG = {
  rood: { on: "#F0453A", off: "#3A2A30" },
  oranje: { on: "#F5A623", off: "#3A3428" },
  groen: { on: "#2DBE6C", off: "#263A30" },
} as const;
export function Stoplicht({ data, update }: WidgetProps) {
  const labels = { rood: "Stil werken", oranje: "Fluisteren", groen: "Overleggen", ...data.labels };
  const active: "rood" | "oranje" | "groen" = data.active ?? "rood";
  const keys = ["rood", "oranje", "groen"] as const;
  return (
    <div className="flex h-full min-h-0 w-full flex-col items-center justify-center gap-2 p-2">
      <svg viewBox="0 0 160 400" preserveAspectRatio="xMidYMid meet" className="min-h-0 w-full flex-1" role="group" aria-label="Stoplicht">
        <defs>
          <filter id="sbGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9" /></filter>
        </defs>
        {/* Strak, vlak stoplicht: één afgeronde behuizing, drie lampen. */}
        <rect x="22" y="6" width="116" height="388" rx="58" fill="#1E2530" />
        {keys.map((k, i) => {
          const cy = 70 + i * 130; const on = active === k; const c = LAMP_SVG[k];
          return (
            <g key={k} role="button" tabIndex={0} aria-label={labels[k]} aria-pressed={on} style={{ cursor: "pointer" }}
              onClick={() => update({ active: k })} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") update({ active: k }); }}>
              {on && <circle cx="80" cy={cy} r="46" fill={c.on} filter="url(#sbGlow)" opacity=".7" />}
              <circle cx="80" cy={cy} r="42" fill={on ? c.on : c.off} />
              {on && <circle cx="66" cy={cy - 14} r="10" fill="#fff" opacity=".25" />}
            </g>
          );
        })}
      </svg>
      <div className="sb-traffic-status shrink-0 text-center font-bold text-foreground" aria-live="polite">{labels[active]}</div>
    </div>
  );
}
export function StoplichtSettings({ data, update }: WidgetProps) {
  return (
    <InstelGroep titel="Tekst bij elke lamp">
      {LIGHTS.map((l) => (
        <label key={l.key} className="flex items-center gap-2 text-sm">
          <span className={cn("h-5 w-5 shrink-0 rounded-full", l.cls)} />
          <input
            className="sb-selectable h-11 w-full rounded-lg border bg-background px-3"
            value={data.labels[l.key]}
            onChange={(e) => update({ labels: { ...data.labels, [l.key]: e.target.value } })}
          />
        </label>
      ))}
    </InstelGroep>
  );
}

/* ---------------- Klok (zonder venster) ---------------- */
export const KLOK_STIJLEN = [["school", "Schoolklok"], ["leren", "Klokkijken"], ["romeins", "Romeins"], ["krijt", "Krijt"], ["modern", "Modern"], ["digitaal", "Digitaal"]] as const;
export const KLOK_ONDERSCHRIFT = [["geen", "Niets"], ["digitaal", "Digitale tijd"], ["woorden", "In woorden"], ["datum", "Datum"]] as const;
const ROMEINS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
type KlokKleuren = { face: string; rim: string; rimW: number; ink: string; uur: string; minuut: string; sec: string; font: string };
const KLOK_KLEUREN: Record<string, KlokKleuren> = {
  school: { face: "#FFFFFF", rim: "var(--primary)", rimW: 9, ink: "#1F2937", uur: "#1F2937", minuut: "#1F2937", sec: "var(--accent)", font: "inherit" },
  leren: { face: "#FFFFFF", rim: "var(--primary)", rimW: 5, ink: "#1F2937", uur: "var(--primary)", minuut: "#0E9F9A", sec: "#94A3B8", font: "inherit" },
  romeins: { face: "#FBF6EA", rim: "#9A7B3F", rimW: 7, ink: "#2B2116", uur: "#2B2116", minuut: "#2B2116", sec: "#9A3B2E", font: "Georgia, 'Times New Roman', serif" },
  krijt: { face: "var(--sb-chalk)", rim: "#7A5A3A", rimW: 8, ink: "#F5F3EA", uur: "#F5F3EA", minuut: "#F5F3EA", sec: "#F7C948", font: "'Comic Sans MS', 'Segoe Print', cursive" },
  modern: { face: "#111827", rim: "#111827", rimW: 2, ink: "#F9FAFB", uur: "#F9FAFB", minuut: "#F9FAFB", sec: "var(--accent)", font: "inherit" },
};
/** Taps toelopende wijzer, met een klein stukje voorbij het midden. */
function Wijzer({ deg, len, w, kleur, staart = 12 }: { deg: number; len: number; w: number; kleur: string; staart?: number }) {
  const p = `${100 - w / 2},${100 + staart} ${100 + w / 2},${100 + staart} ${100 + w * 0.22},${100 - len} ${100 - w * 0.22},${100 - len}`;
  return <polygon points={p} fill={kleur} stroke={kleur} strokeWidth="1.5" strokeLinejoin="round" transform={`rotate(${deg} 100 100)`} />;
}
function Wijzerplaat({ stijl, now, seconden }: { stijl: string; now: Date; seconden: boolean }) {
  const k = KLOK_KLEUREN[stijl] ?? KLOK_KLEUREN["school"]!;
  const { uur, minuut, seconde } = wijzerHoeken(now);
  const leren = stijl === "leren", modern = stijl === "modern";
  const r = leren ? 56 : stijl === "romeins" ? 64 : 63;
  return (
    <svg viewBox="0 0 200 200" className="sb-klok-plaat h-full w-full" role="img" aria-label={`Klok, ${tijdInWoorden(now.getHours(), now.getMinutes())}`}>
      <circle cx="100" cy="100" r={96 - k.rimW / 2} fill={k.face} stroke={k.rim} strokeWidth={k.rimW} />
      {!modern && <circle cx="100" cy="100" r={96 - k.rimW - 1} fill="none" stroke={k.ink} strokeOpacity="0.08" strokeWidth="1" />}
      {Array.from({ length: 60 }).map((_, i) => {
        const groot = i % 5 === 0;
        if (modern && !groot) return null;
        const binnen = leren ? 77 : 96 - k.rimW - 3;
        return <line key={i} x1="100" y1={100 - binnen} x2="100" y2={(100 - binnen) + (modern ? 12 : groot ? 8 : 4)} stroke={leren && !groot ? k.minuut : k.ink}
          strokeWidth={modern ? 5 : groot ? 3.2 : 1.2} strokeLinecap={modern ? "round" : "butt"} transform={`rotate(${i * 6} 100 100)`} opacity={groot ? 1 : 0.7} />;
      })}
      {!modern && Array.from({ length: 12 }).map((_, i) => {
        const a = ((i + 1) * 30 * Math.PI) / 180;
        return (
          <text key={i} x={100 + Math.sin(a) * r} y={100 - Math.cos(a) * r} dy="0.36em" textAnchor="middle" fontSize={stijl === "romeins" ? 15 : leren ? 17 : 19} fontWeight={stijl === "romeins" ? 500 : 700}
            fill={leren ? k.uur : k.ink} fontFamily={k.font}>
            {stijl === "romeins" ? ROMEINS[i] : i + 1}
          </text>
        );
      })}
      {leren && Array.from({ length: 12 }).map((_, i) => {
        const a = ((i + 1) * 30 * Math.PI) / 180;
        return <text key={i} x={100 + Math.sin(a) * 84} y={100 - Math.cos(a) * 84} dy="0.36em" textAnchor="middle" fontSize="9" fontWeight="700" fill={k.minuut}>{String(((i + 1) * 5) % 60).padStart(2, "0")}</text>;
      })}
      <Wijzer deg={uur} len={leren ? 40 : 46} w={modern ? 7 : 8} kleur={k.uur} />
      <Wijzer deg={minuut} len={leren ? 66 : 70} w={modern ? 5 : 5.5} kleur={k.minuut} />
      {seconden && (
        <g transform={`rotate(${seconde} 100 100)`}>
          <line x1="100" y1="120" x2="100" y2={stijl === "school" ? 34 : 22} stroke={k.sec} strokeWidth="1.8" strokeLinecap="round" />
          {stijl === "school" && <circle cx="100" cy="30" r="6" fill={k.sec} />}
        </g>
      )}
      <circle cx="100" cy="100" r="5" fill={seconden ? k.sec : k.uur} />
      <circle cx="100" cy="100" r="1.8" fill={k.face} />
    </svg>
  );
}
function Onderschrift({ soort, now, groot = false }: { soort: string; now: Date; groot?: boolean }) {
  if (soort === "geen") return null;
  const tekst = soort === "woorden" ? tijdInWoorden(now.getHours(), now.getMinutes())
    : soort === "datum" ? datumTekst(now)
    : `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return <div className={cn("sb-klok-tekst shrink-0 truncate text-center font-semibold leading-tight text-foreground", soort === "digitaal" && "tabular-nums")}
    style={{ fontSize: groot ? "clamp(0.9rem, 7cqmin, 3.2rem)" : "clamp(0.9rem, 9cqmin, 4rem)" }}>{tekst}</div>;
}
function Digitaal({ now, seconden, onder }: { now: Date; seconden: boolean; onder: string }) {
  const hh = String(now.getHours()).padStart(2, "0"), mm = String(now.getMinutes()).padStart(2, "0"), ss = String(now.getSeconds()).padStart(2, "0");
  const breed = seconden ? 5.6 : 4.2; // breedte van de tijd in "em", voor passend lettertype
  return (
    <div className="flex h-full w-full flex-col items-center justify-center" style={{ gap: "2cqh" }}>
      <div className="sb-klok-digitaal flex items-baseline font-bold leading-none tracking-tight text-foreground tabular-nums"
        style={{ fontSize: `min(${92 / breed}cqw, ${onder === "geen" ? 62 : 48}cqh)` }}>
        <span>{hh}</span><span className="sb-klok-dubbelepunt -mx-[0.04em] pb-[0.08em]">:</span><span>{mm}</span>
        {seconden && <span className="ml-[0.12em] text-[0.42em] text-primary">{ss}</span>}
      </div>
      {onder !== "geen" && onder !== "digitaal" && <Onderschrift soort={onder} now={now} groot />}
    </div>
  );
}
export function Klok({ data }: WidgetProps) {
  const now = new Date(useNow(1000));
  const stijl = KLOK_STIJLEN.some(([k]) => k === data.stijl) ? (data.stijl as string) : "school";
  const seconden = data.seconden !== false;
  const onder = typeof data.onder === "string" ? data.onder : "geen";
  if (stijl === "digitaal") return <div className="h-full p-2"><Digitaal now={now} seconden={seconden} onder={onder === "digitaal" ? "datum" : onder} /></div>;
  return (
    <div className="flex h-full flex-col items-center justify-center p-1.5" style={{ gap: "1.5cqh" }}>
      <div className="relative min-h-0 w-full flex-1"><Wijzerplaat stijl={stijl} now={now} seconden={seconden} /></div>
      <Onderschrift soort={onder} now={now} />
    </div>
  );
}
export function KlokSettings({ data, update }: WidgetProps) {
  const digitaal = data.stijl === "digitaal";
  return (
    <>
      <InstelGroep titel="Stijl">
        <Keuze value={data.stijl} opties={KLOK_STIJLEN} onChange={(k) => update({ stijl: k })} kolommen={2} />
      </InstelGroep>
      <InstelGroep titel="Eronder">
        <Keuze value={typeof data.onder === "string" ? data.onder : "geen"} opties={digitaal ? KLOK_ONDERSCHRIFT.filter(([k]) => k !== "digitaal") : KLOK_ONDERSCHRIFT} onChange={(k) => update({ onder: k })} kolommen={2} />
      </InstelGroep>
      <InstelGroep titel="Seconden">
        <Keuze value={data.seconden !== false} opties={[[true, "Tonen"], [false, "Verbergen"]] as const} onChange={(v) => update({ seconden: v })} />
      </InstelGroep>
    </>
  );
}

/* ---------------- Stopwatch ---------------- */
export function Stopwatch({ data, update }: WidgetProps) {
  const now = useNow(33, data.running);
  const elapsed = data.running ? data.elapsed + (now - data.startAt) : data.elapsed;
  const [, force] = useState(0);
  return (
    <div tabIndex={0} aria-label="Stopwatch, spatiebalk = start/pauze" className="flex h-full flex-col items-center justify-center gap-3 p-3 text-center outline-none"
      onKeyDown={(e) => { if (e.code === "Space" && e.target === e.currentTarget) { e.preventDefault(); update(data.running ? { running: false, elapsed } : { running: true, startAt: Date.now() }); } }}>
      {data.analoog && (
        <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0">
          <circle cx="50" cy="50" r="46" fill="var(--card)" stroke="var(--primary)" strokeWidth="4" />
          <line x1="50" y1="50" x2="50" y2="10" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${((elapsed / 1000) % 60) * 6} 50 50)`} />
          <circle cx="50" cy="50" r="3" fill="var(--accent)" />
        </svg>
      )}
      <div className="font-mono text-[clamp(2rem,min(14cqw,28cqh),14rem)] font-bold tabular-nums leading-none text-foreground">{fmtMs(elapsed, true)}</div>
      <div className="flex flex-wrap justify-center gap-2">
        {data.running ? (
          <button className={cn(btn, "bg-warning text-warning-foreground")} onClick={() => update({ running: false, elapsed })}>
            <Pause className="mr-1 inline h-4 w-4" />Pauze
          </button>
        ) : (
          <button className={cn(btn, "bg-primary text-primary-foreground")} onClick={() => update({ running: true, startAt: Date.now() })}>
            <Play className="mr-1 inline h-4 w-4" />Start
          </button>
        )}
        <button className={btn} disabled={!data.running} onClick={() => update({ laps: [elapsed, ...data.laps].slice(0, 99) })}>
          <Flag className="mr-1 inline h-4 w-4" />Ronde
        </button>
        <button className={btn} onClick={() => { update({ running: false, elapsed: 0, laps: [] }); force((n) => n + 1); }}>
          <RotateCcw className="mr-1 inline h-4 w-4" />Reset
        </button>
      </div>
      {data.laps.length > 0 && <ol className="max-h-[40%] w-full max-w-sm overflow-y-auto text-sm">
        {data.laps.map((l: number, i: number) => {
          const split = l - (data.laps[i + 1] ?? 0);
          const splits = data.laps.map((x: number, j: number) => x - (data.laps[j + 1] ?? 0));
          const best = splits.length > 1 && split === Math.min(...splits), worst = splits.length > 1 && split === Math.max(...splits);
          return (
          <li key={i} className={cn("flex justify-between border-b border-border py-1 font-mono tabular-nums", best && "text-success", worst && "text-destructive")}>
            <span className="text-muted-foreground">Ronde {data.laps.length - i}</span>
            <span>{fmtMs(split, true)}</span>
          </li>);
        })}
      </ol>}
    </div>
  );
}
export function StopwatchSettings({ data, update }: WidgetProps) {
  return (
    <InstelGroep titel="Weergave">
      <Keuze value={!!data.analoog} opties={[[false, "Cijfers"], [true, "Wijzerplaat"]] as const} onChange={(v) => update({ analoog: v })} />
    </InstelGroep>
  );
}

/* ---------------- Tijd: timer + stopwatch in één ---------------- */
export function Tijd(props: WidgetProps) {
  const modus = props.data.modus === "stopwatch" ? "stopwatch" : "timer";
  const d = { running: false, startAt: 0, elapsed: 0, laps: [], ...props.data.sw };
  const sw: WidgetProps = { ...props, data: d, update: (p) => props.update({ sw: { ...d, ...p } }) };
  return (
    <div className="flex h-full flex-col">
      <div className="sb-wissel mx-auto mt-2 flex shrink-0 rounded-full bg-muted p-0.5 text-xs font-semibold">
        {([["timer", "Timer"], ["stopwatch", "Stopwatch"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => props.update({ modus: k })} className={cn("rounded-full px-3 py-1 transition", modus === k ? "bg-card text-foreground shadow" : "text-muted-foreground")}>{l}</button>
        ))}
      </div>
      <div className="min-h-0 flex-1">{modus === "timer" ? <Timer {...props} /> : <Stopwatch {...sw} />}</div>
    </div>
  );
}
export function TijdSettings(props: WidgetProps) {
  if (props.data.modus !== "stopwatch") return <TimerSettings {...props} />;
  const d = { ...props.data.sw };
  return <StopwatchSettings {...props} data={d} update={(p) => props.update({ sw: { ...d, ...p } })} />;
}
