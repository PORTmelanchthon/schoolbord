import { useState } from "react";
import { Square, Volume2 } from "lucide-react";
import type { WidgetProps } from "../registry";
import { SOUNDS, playSound, stopAll } from "../audio";
import { cn } from "@/lib/utils";

export { stopAll };

const GROEPEN = ["Orde", "Feest", "Humor"] as const;

export function Geluiden({ data, update }: WidgetProps) {
  const vol = typeof data.volume === "number" ? data.volume : 0.7;
  const [groep, setGroep] = useState<(typeof GROEPEN)[number] | "Alles">("Alles");
  const [actief, setActief] = useState<string | null>(null);
  const lijst = groep === "Alles" ? SOUNDS : SOUNDS.filter((s) => s.groep === groep);
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="flex gap-1">
        {(["Alles", ...GROEPEN] as const).map((g) => (
          <button key={g} onClick={() => setGroep(g)}
            className={cn("rounded-full px-3 py-1 text-xs font-semibold transition", groep === g ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70")}>{g}</button>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-[minmax(76px,1fr)] content-start gap-2 overflow-auto" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(clamp(92px, 14cqi, 260px), 1fr))" }}>
        {lijst.map((s) => (
          <button key={s.id}
            onClick={() => { playSound(s.id, vol); setActief(s.id); setTimeout(() => setActief((a) => (a === s.id ? null : a)), 600); }}
            className={cn("group @container relative flex min-h-[72px] flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl p-1 text-center transition active:scale-[.98]",
              actief === s.id && "sb-pop")}
            style={{ background: `${s.kleur}1a` }}>
            <span className="text-[clamp(1.5rem,32cqi,5rem)] leading-none transition group-hover:scale-110">{s.emoji}</span>
            <span className="max-w-full px-0.5 text-[clamp(0.7rem,12.5cqi,1.6rem)] font-semibold leading-tight text-foreground [overflow-wrap:anywhere]">{s.label}</span>
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <label className="flex flex-1 items-center gap-2 text-sm text-muted-foreground">
          <Volume2 className="h-4 w-4" />
          <input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => update({ volume: Number(e.target.value) })} className="flex-1 accent-[var(--primary)]" aria-label="Volume" />
        </label>
        <button onClick={stopAll} className="rounded-lg bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground active:scale-95">
          <Square className="mr-1 inline h-3.5 w-3.5" />Stop
        </button>
      </div>
    </div>
  );
}
