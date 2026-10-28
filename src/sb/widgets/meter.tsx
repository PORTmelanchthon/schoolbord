import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import type { WidgetProps } from "../registry";
import { cn } from "@/lib/utils";

/** Geluidsmeter: microfoon wordt alleen lokaal gemeten, er wordt niets opgenomen of verstuurd. */
export function Geluidsmeter({ data, update }: WidgetProps) {
  const grens: number = typeof data.grens === "number" ? data.grens : 60;
  const [on, setOn] = useState(false);
  const [level, setLevel] = useState(0);
  const [fout, setFout] = useState<string | null>(null);
  const [teHard, setTeHard] = useState(0);
  const stop = useRef<() => void>(() => {});

  useEffect(() => () => stop.current(), []);

  const start = async () => {
    setFout(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Float32Array(an.fftSize);
      let smooth = 0, raf = 0, last = 0;
      const tick = () => {
        an.getFloatTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += v * v;
        const db = 20 * Math.log10(Math.sqrt(sum / buf.length) + 1e-6); // ~ -100..0
        const pct = Math.max(0, Math.min(100, (db + 70) * (100 / 60)));
        smooth = smooth * 0.85 + pct * 0.15;
        const now = performance.now();
        if (now - last > 80) { setLevel(smooth); last = now; }
        raf = requestAnimationFrame(tick);
      };
      tick();
      stop.current = () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {}); };
      setOn(true);
    } catch {
      setFout("Geen toegang tot de microfoon. Sta de microfoon toe in je browser.");
    }
  };
  const uit = () => { stop.current(); stop.current = () => {}; setOn(false); setLevel(0); };

  const over = on && level > grens;
  useEffect(() => { if (over) setTeHard((n) => n + 1); }, [over]);
  const kleur = level > grens ? "bg-destructive" : level > grens * 0.75 ? "bg-[var(--sb-warn,#F08A24)]" : "bg-[var(--sb-ok,#22A06B)]";
  const gezicht = !on ? "🎤" : level > grens ? "😱" : level > grens * 0.75 ? "😐" : "😊";

  return (
    <div className={cn("flex h-full flex-col gap-3 p-3 transition-colors", over && "bg-destructive/15")}>
      <div className="flex flex-1 items-center gap-4">
        <div className="relative h-full min-h-24 w-10 overflow-hidden rounded-full bg-muted">
          <div className={cn("absolute inset-x-0 bottom-0 transition-[height] duration-100", kleur)} style={{ height: `${level}%` }} />
          <div className="absolute inset-x-0 border-t-2 border-dashed border-foreground" style={{ bottom: `${grens}%` }} />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <span className="text-[clamp(3rem,min(18cqw,25cqh),12rem)] leading-none">{gezicht}</span>
          <span className="mt-2 text-lg font-bold text-foreground">{!on ? "Meter staat uit" : over ? "Te luid!" : "Goed zo"}</span>
          {on && <span className="text-sm text-muted-foreground">{teHard}× te luid</span>}
        </div>
      </div>
      {fout && <p className="text-sm font-medium text-destructive">{fout}</p>}
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        Grens
        <input type="range" min={10} max={95} value={grens} onChange={(e) => update({ grens: Number(e.target.value) })} className="flex-1" aria-label="Geluidsgrens" />
      </label>
      <div className="flex gap-2">
        <button onClick={on ? uit : start} className={cn("flex-1 rounded-lg px-3 py-2 text-sm font-semibold active:scale-95", on ? "bg-muted" : "bg-primary text-primary-foreground")}>
          {on ? <><MicOff className="mr-1 inline h-4 w-4" />Stoppen</> : <><Mic className="mr-1 inline h-4 w-4" />Start meten</>}
        </button>
        {on && <button onClick={() => setTeHard(0)} className="rounded-lg bg-muted px-3 py-2 text-sm font-semibold">Teller op 0</button>}
      </div>
    </div>
  );
}
