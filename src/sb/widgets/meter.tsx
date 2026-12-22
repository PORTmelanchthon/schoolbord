import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import type { WidgetProps } from "../registry";
import { cn } from "@/lib/utils";

/** Punt op de boog: 0 = links, 100 = rechts. */
const punt = (p: number, r = 78): [number, number] => { const a = Math.PI * (1 - p / 100); return [100 + r * Math.cos(a), 98 - r * Math.sin(a)]; };
const boogPad = (van: number, tot: number) => { const [a, b] = punt(van), [c, d] = punt(tot); return `M${a} ${b} A78 78 0 0 1 ${c} ${d}`; };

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
  const bijna = on && !over && level > grens * 0.75;
  const gezicht = over ? "😱" : bijna ? "😐" : "😊";
  const boog = (van: number, tot: number, kleur: string) => <path d={boogPad(van, tot)} fill="none" stroke={kleur} strokeWidth="15" />;
  const [gx, gy] = punt(grens, 93), [hx, hy] = punt(grens, 63);

  return (
    <div className={cn("gx", over && "gx-luid")}>
      <div className="gx-meter">
        <svg viewBox="0 0 200 118" role="img" aria-label={on ? `Geluid ${Math.round(level)} van 100, grens ${grens}` : "Meter staat uit"}>
          <g opacity={on ? 1 : 0.45}>
            {boog(0, grens * 0.75, "var(--traffic-green)")}
            {boog(grens * 0.75, grens, "var(--traffic-amber)")}
            {boog(grens, 100, "var(--traffic-red)")}
          </g>
          <line x1={hx} y1={hy} x2={gx} y2={gy} stroke="var(--foreground)" strokeWidth="2.5" strokeLinecap="round" />
          <g className="gx-naald" style={{ transform: `rotate(${level * 1.8 - 90}deg)` }}><path d="M100 24 L103.5 60 L96.5 60 Z" fill="var(--foreground)" /></g>
          {on ? <text x="100" y="95" textAnchor="middle" fontSize="42">{gezicht}</text> : <Mic x="82" y="58" width="36" height="36" color="var(--muted-foreground)" />}
          <text x="100" y="114" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">{!on ? "Meter staat uit" : over ? "Te luid!" : bijna ? "Bijna te luid" : "Goed zo"}</text>
        </svg>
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
        {on && <button onClick={() => setTeHard(0)} className="rounded-lg bg-muted px-3 py-2 text-sm font-semibold">{teHard}× te luid, wissen</button>}
      </div>
    </div>
  );
}
