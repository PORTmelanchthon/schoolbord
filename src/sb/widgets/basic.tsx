import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Flag } from "lucide-react";
import type { WidgetProps } from "../registry";
import { beep, fmtMs, useNow } from "../hooks";
import { cn } from "@/lib/utils";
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
  const step = "w-full rounded-lg bg-muted py-0 text-base font-bold leading-none hover:bg-muted/70 active:scale-95";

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
    <div tabIndex={0} onKeyDown={spatie} className={cn("flex h-full flex-col items-center justify-center-safe gap-1.5 p-2 text-center outline-none", pulse && "animate-pulse", data.done && "sb-flash rounded-b-xl")}>
      <div className="flex items-center gap-1" style={{ color: tone }}>
        {digits.map((d, i) => (
          <div key={i} className="flex items-center gap-1">
            {i === 2 && <span className={cn("font-mono text-[clamp(2rem,min(12cqw,14cqh),16rem)] font-bold leading-none", "")}>:</span>}
            <div className="flex w-[clamp(2rem,min(11cqw,13cqh),14rem)] flex-col items-center gap-1">
              <button className={cn(step, busy && "invisible")} aria-hidden={busy} tabIndex={busy ? -1 : 0} aria-label="Plus" onClick={() => add(steps[i]!)}>+</button>
              <span className={cn("font-mono text-[clamp(2rem,min(12cqw,14cqh),16rem)] font-bold leading-none tabular-nums")}>{d}</span>
              <button className={cn(step, busy && "invisible")} aria-hidden={busy} tabIndex={busy ? -1 : 0} aria-label="Min" onClick={() => add(-steps[i]!)}>−</button>
            </div>
          </div>
        ))}
      </div>
      <div className="h-2 w-full max-w-sm overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full transition-all duration-200" style={{ width: `${frac * 100}%`, background: tone }} />
      </div>
      <TimerControls data={data} update={update} presets={presets} add={add} />
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function TimerControls({ data, update, presets }: { data: any; update: WidgetProps["update"]; presets: number[]; add: (ms: number) => void }) {
  return (
    <div className="flex flex-col items-center gap-2">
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
    <div className="flex items-center gap-2">
      <span className="w-16 text-xs font-semibold text-muted-foreground">Weergave</span>
      {([["Cijfers", false], ["Schijf", true]] as const).map(([l, v]) => (
        <button key={l} onClick={() => update({ schijf: v })} className={cn("rounded px-3 py-1 text-sm", !!data.schijf === v ? "bg-primary text-primary-foreground" : "bg-muted")}>{l}</button>
      ))}
    </div>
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
  rood: { on: "#FF3B30", off: "#3A1214" },
  oranje: { on: "#FFB020", off: "#3A2A0C" },
  groen: { on: "#22C55E", off: "#0E2A18" },
} as const;
export function Stoplicht({ data, update }: WidgetProps) {
  const labels = { rood: "Stil werken", oranje: "Fluisteren", groen: "Overleggen", ...data.labels };
  const active: "rood" | "oranje" | "groen" = data.active ?? "rood";
  const keys = ["rood", "oranje", "groen"] as const;
  return (
    <div className="flex h-full min-h-0 w-full flex-col items-center justify-center gap-2 p-2">
      <svg viewBox="0 0 160 400" preserveAspectRatio="xMidYMid meet" className="min-h-0 w-full flex-1" role="group" aria-label="Stoplicht">
        <defs>
          <linearGradient id="sbBody" x1="0" x2="1"><stop offset="0" stopColor="#1F2933" /><stop offset=".5" stopColor="#374151" /><stop offset="1" stopColor="#111827" /></linearGradient>
          <radialGradient id="sbGlass" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".35" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <filter id="sbGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10" /></filter>
        </defs>
        <rect x="70" y="372" width="20" height="28" fill="#1F2933" />
        {keys.map((k, i) => {
          const y = 8 + i * 122; const cy = y + 62; const on = active === k; const c = LAMP_SVG[k];
          return (
            <g key={k} role="button" tabIndex={0} aria-label={labels[k]} aria-pressed={on} style={{ cursor: "pointer" }}
              onClick={() => update({ active: k })} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") update({ active: k }); }}>
              <rect x="14" y={y} width="132" height="116" rx="18" fill="url(#sbBody)" stroke="#0B1015" strokeWidth="3" />
              {[[24, y + 10], [136, y + 10], [24, y + 106], [136, y + 106]].map(([bx, by]) => <circle key={`${bx}-${by}`} cx={bx} cy={by} r="2.5" fill="#6B7280" />)}
              {on && <circle cx="80" cy={cy} r="44" fill={c.on} filter="url(#sbGlow)" opacity=".85" />}
              <circle cx="80" cy={cy} r="40" fill="#05080B" />
              <circle cx="80" cy={cy} r="35" fill={on ? c.on : c.off} />
              <circle cx="80" cy={cy} r="35" fill="url(#sbGlass)" opacity={on ? 1 : 0.35} />
              <path d={`M38 ${cy - 6} Q40 ${cy - 50} 80 ${cy - 50} Q120 ${cy - 50} 122 ${cy - 6} L130 ${cy - 4} Q128 ${cy - 58} 80 ${cy - 58} Q32 ${cy - 58} 30 ${cy - 4} Z`} fill="#0B1015" />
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
    <div className="space-y-2">
      {LIGHTS.map((l) => (
        <label key={l.key} className="flex items-center gap-2 text-sm">
          <span className={cn("h-4 w-4 shrink-0 rounded-full", l.cls)} />
          <input
            className="sb-selectable w-full rounded border bg-background px-2 py-1"
            value={data.labels[l.key]}
            onChange={(e) => update({ labels: { ...data.labels, [l.key]: e.target.value } })}
          />
        </label>
      ))}
    </div>
  );
}

/* ---------------- Analoge klok ---------------- */
export const KLOK_STIJLEN = [["school", "Schoolklok"], ["leren", "Klokkijken"], ["romeins", "Romeins"], ["krijt", "Krijt"], ["modern", "Modern"]] as const;
const ROMEINS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
function Wijzerplaat({ stijl, now }: { stijl: string; now: Date }) {
  const s = now.getSeconds();
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  const face = stijl === "krijt" ? "var(--sb-chalk)" : stijl === "modern" ? "var(--foreground)" : "var(--card)";
  const ink = stijl === "krijt" || stijl === "modern" ? "var(--card)" : "var(--foreground)";
  const leren = stijl === "leren";
  const r = leren ? 56 : 66;
  const hand = (deg: number, len: number, w: number, color: string) => (
    <line x1="100" y1="100" x2="100" y2={100 - len} stroke={color} strokeWidth={w} strokeLinecap="round" transform={`rotate(${deg} 100 100)`} />
  );
  return (
    <svg viewBox="0 0 200 200" className="h-full max-h-full w-full">
      <circle cx="100" cy="100" r="95" fill={face} stroke={stijl === "krijt" || stijl === "modern" ? ink : "var(--primary)"} strokeWidth={stijl === "krijt" || stijl === "modern" ? 3 : 8} />
      {Array.from({ length: 60 }).map((_, i) => (
        <line key={i} x1="100" y1="10" x2="100" y2={i % 5 === 0 ? 22 : 15} stroke={ink} strokeWidth={i % 5 === 0 ? 3 : 1} transform={`rotate(${i * 6} 100 100)`} opacity={stijl === "modern" && i % 5 ? 0 : 1} />
      ))}
      {stijl !== "modern" && Array.from({ length: 12 }).map((_, i) => {
        const a = ((i + 1) * 30 * Math.PI) / 180;
        return (
          <text key={i} x={100 + Math.sin(a) * r} y={100 - Math.cos(a) * r + 7} textAnchor="middle" fontSize={stijl === "romeins" ? 15 : 19} fontWeight="600" fill={ink} fontFamily={stijl === "krijt" ? "cursive" : stijl === "romeins" ? "serif" : "inherit"}>
            {stijl === "romeins" ? ROMEINS[i] : i + 1}
          </text>
        );
      })}
      {leren && Array.from({ length: 12 }).map((_, i) => {
        const a = ((i + 1) * 30 * Math.PI) / 180;
        return <text key={i} x={100 + Math.sin(a) * 80} y={100 - Math.cos(a) * 80 + 3.5} textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--accent)">{((i + 1) * 5) % 60}</text>;
      })}
      {hand(h * 30, 48, 7, ink)}
      {hand(m * 6, 70, 4.5, ink)}
      {hand(s * 6, 78, 2, "var(--accent)")}
      <circle cx="100" cy="100" r="5" fill="var(--accent)" />
    </svg>
  );
}
export function Klok({ data, update }: WidgetProps) {
  const now = new Date(useNow(1000));
  const ids = KLOK_STIJLEN.map(([k]) => k as string);
  const idx = Math.max(0, ids.indexOf(data.stijl));
  const [anim, setAnim] = useState<{ from: number; dir: 1 | -1; key: number } | null>(null);
  const startX = useRef<number | null>(null);
  const ga = (dir: 1 | -1) => {
    setAnim({ from: idx, dir, key: Date.now() });
    update({ stijl: ids[(idx + dir + ids.length) % ids.length] });
  };
  const pijl = "absolute top-1/2 z-10 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-full bg-card/90 text-xl font-bold shadow-md opacity-60 transition hover:opacity-100 active:scale-90";
  return (
    <div className="group relative flex h-full flex-col items-center justify-center overflow-hidden p-3"
      onPointerDown={(e) => { startX.current = e.clientX; }}
      onPointerUp={(e) => { if (startX.current == null) return; const dx = e.clientX - startX.current; startX.current = null; if (Math.abs(dx) > 40) ga(dx < 0 ? 1 : -1); }}>
      <div className="relative min-h-0 w-full flex-1">
        {anim && <div key={`o${anim.key}`} className="absolute inset-0 sb-klok-uit" style={{ ["--dir" as string]: anim.dir }}><Wijzerplaat stijl={ids[anim.from]!} now={now} /></div>}
        <div key={`n${anim?.key ?? 0}`} className={cn("absolute inset-0", anim && "sb-klok-in")} style={{ ["--dir" as string]: anim?.dir ?? 1 }} onAnimationEnd={() => setAnim(null)}>
          <Wijzerplaat stijl={ids[idx]!} now={now} />
        </div>
      </div>
      <button aria-label="Vorige wijzerplaat" className={cn(pijl, "left-1")} onPointerDown={(e) => e.stopPropagation()} onClick={() => ga(-1)}>‹</button>
      <button aria-label="Volgende wijzerplaat" className={cn(pijl, "right-1")} onPointerDown={(e) => e.stopPropagation()} onClick={() => ga(1)}>›</button>
      <div className="mt-1 flex gap-1" aria-hidden>{ids.map((k, i) => <span key={k} className={cn("h-1.5 w-1.5 rounded-full", i === idx ? "bg-primary" : "bg-muted-foreground/30")} />)}</div>
    </div>
  );
}
export function KlokSettings({ data, update }: WidgetProps) {
  return (
    <div className="flex flex-wrap gap-1">
      {KLOK_STIJLEN.map(([k, l]) => (
        <button key={k} onClick={() => update({ stijl: k })} className={cn("flex-1 rounded px-2 py-1 text-sm", data.stijl === k ? "bg-primary text-primary-foreground" : "bg-muted")}>
          {l}
        </button>
      ))}
    </div>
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
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={!!data.analoog} onChange={(e) => update({ analoog: e.target.checked })} />
      Analoge wijzerplaat tonen
    </label>
  );
}

/* ---------------- Tijd: timer + stopwatch in één ---------------- */
export function Tijd(props: WidgetProps) {
  const modus = props.data.modus === "stopwatch" ? "stopwatch" : "timer";
  const d = { running: false, startAt: 0, elapsed: 0, laps: [], ...props.data.sw };
  const sw: WidgetProps = { ...props, data: d, update: (p) => props.update({ sw: { ...d, ...p } }) };
  return (
    <div className="flex h-full flex-col">
      <div className="mx-auto mt-2 flex shrink-0 rounded-full bg-muted p-0.5 text-xs font-semibold">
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
