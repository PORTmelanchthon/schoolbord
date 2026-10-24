import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Flag } from "lucide-react";
import type { WidgetProps } from "../registry";
import { beep, fmtMs, useNow } from "../hooks";
import { cn } from "@/lib/utils";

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
      update({ running: false, remaining: 0, endAt: null, done: true });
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
  const step = "w-full rounded-lg bg-muted py-1 text-xl font-bold leading-none hover:bg-muted/70 active:scale-95";

  const total = Math.max(data.laatst || 0, left, 1);
  const frac = Math.min(1, left / total);
  const urgent = data.running && left <= 60000;
  const tone = data.done ? "var(--destructive)" : urgent ? "var(--warning)" : "var(--primary)";
  const presets = [3, 5, 10, 15];

  if (data.schijf) {
    const a = frac * 2 * Math.PI;
    const x = 100 + 88 * Math.sin(a), y = 100 - 88 * Math.cos(a);
    const path = frac >= 0.9999 ? "" : `M100 100 L100 12 A88 88 0 ${frac > 0.5 ? 1 : 0} 1 ${x} ${y} Z`;
    return (
      <div className={cn("flex h-full flex-col items-center justify-center gap-2 p-3", data.done && "sb-flash rounded-b-xl")}>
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
    <div className={cn("flex h-full flex-col items-center justify-center gap-3 p-3", data.done && "sb-flash rounded-b-xl")}>
      <div className="flex items-center gap-1" style={{ color: tone }}>
        {digits.map((d, i) => (
          <div key={i} className="flex items-center gap-1">
            {i === 2 && <span className={cn("font-mono text-[clamp(2.5rem,12cqw,7rem)] font-bold leading-none", "")}>:</span>}
            <div className="flex w-[clamp(2.5rem,11cqw,5.5rem)] flex-col items-center gap-1">
              <button className={step} aria-label="Plus" onClick={() => add(steps[i]!)}>+</button>
              <span className={cn("font-mono text-[clamp(2.5rem,12cqw,7rem)] font-bold leading-none tabular-nums")}>{d}</span>
              <button className={step} aria-label="Min" onClick={() => add(-steps[i]!)}>−</button>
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
      {!data.running && (
        <div className="flex gap-1">
          {presets.map((m) => (
            <button key={m} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold hover:bg-primary hover:text-primary-foreground"
              onClick={() => update({ remaining: m * 60000, laatst: m * 60000, done: false })}>{m} min</button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        {data.running ? (
          <button
            className={cn(btn, "bg-warning text-warning-foreground hover:bg-warning/90")}
            onClick={() => update({ running: false, remaining: Math.max(0, data.endAt - Date.now()), endAt: null })}
          >
            <Pause className="mr-1 inline h-4 w-4" /> Pauze
          </button>
        ) : (
          <button
            className={cn(btn, "bg-primary text-primary-foreground hover:bg-primary/90")}
            disabled={data.remaining <= 0}
            onClick={() =>
              update({ running: true, endAt: Date.now() + data.remaining, laatst: data.remaining, done: false })
            }
          >
            <Play className="mr-1 inline h-4 w-4" /> Start
          </button>
        )}
        <button
          className={btn}
          onClick={() =>
            update({
              running: false,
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

