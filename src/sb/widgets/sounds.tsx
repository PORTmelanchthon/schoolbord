import { useState } from "react";
import { Square, Volume2 } from "lucide-react";
import type { WidgetProps } from "../registry";
import { SOUNDS, playSound, stopAll } from "../audio";
import { usePassend } from "../passend";
import { cn } from "@/lib/utils";

export { stopAll };

const GROEPEN = ["Orde", "Feest", "Humor"] as const;

export function Geluiden({ data, update }: WidgetProps) {
  const vol = typeof data.volume === "number" ? data.volume : 0.7;
  const [groep, setGroep] = useState<(typeof GROEPEN)[number] | "Alles">("Alles");
  const [actief, setActief] = useState<string | null>(null);
  const lijst = groep === "Alles" ? SOUNDS : SOUNDS.filter((s) => s.groep === groep);
  const { ref, kolommen, rijen } = usePassend(lijst.length, 1.45);
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="gl-boven">
        {(["Alles", ...GROEPEN] as const).map((g) => (
          <button key={g} onClick={() => setGroep(g)}
            className={cn("rounded-full px-3 py-1 text-xs font-semibold transition", groep === g ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70")}>{g}</button>
        ))}
        <label className="gl-volume text-muted-foreground">
          <Volume2 className="h-5 w-5 shrink-0" />
          <input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => update({ volume: Number(e.target.value) })} aria-label="Volume" />
        </label>
        <button onClick={stopAll} aria-label="Alle geluiden stoppen" className="gl-stop rounded-xl bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground active:scale-95">
          <Square className="inline h-4 w-4" /><span>Stop</span>
        </button>
      </div>
      <div ref={ref} className="gl-raster" style={{ gridTemplateColumns: `repeat(${kolommen}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rijen}, minmax(0, 1fr))` }}>
        {lijst.map((s) => (
          <button key={s.id}
            onClick={() => { playSound(s.id, vol); setActief(s.id); setTimeout(() => setActief((a) => (a === s.id ? null : a)), 600); }}
            className={cn("gl-knop",
              actief === s.id && "sb-pop")}
            style={{ background: `${s.kleur}24` }}>
            <span className="gl-beeld" aria-hidden>{s.emoji}</span>
            <span className="gl-naam">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
