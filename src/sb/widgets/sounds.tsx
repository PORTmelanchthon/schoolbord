import { Square } from "lucide-react";
import type { WidgetProps } from "../registry";
import { cn } from "@/lib/utils";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
function audio(vol: number) {
  ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  if (!master) { master = ctx.createGain(); master.connect(ctx.destination); }
  master.gain.value = vol;
  return { c: ctx, out: master };
}
export function stopAll() {
  if (!ctx || !master) return;
  master.disconnect();
  master = null;
}

type A = { c: AudioContext; out: GainNode };
function tone({ c, out }: A, f: number, t: number, d: number, type: OscillatorType = "sine", v = 0.4, fEnd?: number) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, c.currentTime + t);
  if (fEnd) o.frequency.linearRampToValueAtTime(fEnd, c.currentTime + t + d);
  const s = c.currentTime + t;
  g.gain.setValueAtTime(0.0001, s);
  g.gain.exponentialRampToValueAtTime(v, s + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(g).connect(out); o.start(s); o.stop(s + d + 0.05);
}
function noise({ c, out }: A, t: number, d: number, v = 0.4, filter: BiquadFilterType = "bandpass", freq = 1500, fade = true) {
  const len = Math.ceil(c.sampleRate * d), buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf; f.type = filter; f.frequency.value = freq;
  const s = c.currentTime + t;
  g.gain.setValueAtTime(0.0001, s);
  g.gain.exponentialRampToValueAtTime(v, s + (fade ? 0.15 : 0.005));
  g.gain.setValueAtTime(v, s + Math.max(0.01, d - (fade ? 0.3 : 0.05)));
  g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  src.connect(f).connect(g).connect(out); src.start(s); src.stop(s + d);
}

const N: Record<string, number> = { C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, Bb4: 466, C5: 523, E5: 659, G5: 784 };
const SOUNDS: { id: string; label: string; emoji: string; play: (a: A) => void }[] = [
  { id: "stilte", label: "Ssssst!", emoji: "🤫", play: (a) => noise(a, 0, 2.2, 0.5, "highpass", 3500) },
  { id: "bel", label: "Bel", emoji: "🔔", play: (a) => { [0, 0.5].forEach((t) => { tone(a, 1320, t, 1.2, "sine", 0.4); tone(a, 2640, t, 0.6, "sine", 0.1); }); } },
  { id: "gong", label: "Gong", emoji: "🥁", play: (a) => { tone(a, 110, 0, 4, "sine", 0.6); tone(a, 220, 0, 3, "triangle", 0.2); tone(a, 331, 0, 2, "sine", 0.1); } },
  { id: "applaus", label: "Applaus", emoji: "👏", play: (a) => { for (let i = 0; i < 90; i++) noise(a, Math.random() * 3, 0.06, 0.15 + Math.random() * 0.2, "bandpass", 1200 + Math.random() * 1500, false); } },
  { id: "goed", label: "Goed zo!", emoji: "✅", play: (a) => { tone(a, N.C5!, 0, 0.25, "triangle"); tone(a, N.E5!, 0.12, 0.25, "triangle"); tone(a, N.G5!, 0.24, 0.5, "triangle"); } },
  { id: "fout", label: "Fout", emoji: "❌", play: (a) => { tone(a, 140, 0, 0.35, "sawtooth", 0.3); tone(a, 120, 0.4, 0.6, "sawtooth", 0.3); } },
  { id: "tromgeroffel", label: "Tromgeroffel", emoji: "🥁", play: (a) => { for (let i = 0; i < 40; i++) noise(a, i * 0.05, 0.05, 0.1 + i * 0.008, "lowpass", 800, false); noise(a, 2.05, 0.6, 0.6, "highpass", 4000, false); tone(a, 80, 2.05, 0.4, "sine", 0.7); } },
  { id: "tada", label: "Ta-da!", emoji: "🎉", play: (a) => { tone(a, N.G4!, 0, 0.15, "square", 0.2); [N.C5, N.E5, N.G5].forEach((f) => tone(a, f!, 0.18, 1.2, "square", 0.15)); } },
  { id: "jammer", label: "Wah wah", emoji: "🎺", play: (a) => { [[392, 0], [370, 0.45], [349, 0.9]].forEach(([f, t]) => tone(a, f!, t!, 0.45, "sawtooth", 0.25)); tone(a, 330, 1.35, 1.2, "sawtooth", 0.25, 300); } },
  { id: "boing", label: "Boing", emoji: "🤪", play: (a) => tone(a, 150, 0, 0.6, "sine", 0.5, 600) },
  { id: "tik", label: "Tik-tak", emoji: "⏰", play: (a) => { for (let i = 0; i < 8; i++) tone(a, i % 2 ? 1200 : 900, i * 0.5, 0.05, "square", 0.25); } },
  { id: "verjaardag", label: "Lang zal ze leven", emoji: "🎂", play: (a) => {
    // "Happy birthday"-melodie
    const m: [string, number][] = [["G4", 0.75], ["G4", 0.25], ["A4", 1], ["G4", 1], ["C5", 1], ["B4", 2], ["G4", 0.75], ["G4", 0.25], ["A4", 1], ["G4", 1], ["D5", 1], ["C5", 2]];
    const f: Record<string, number> = { ...N, B4: 494, D5: 587 };
    let t = 0; const beat = 0.4;
    m.forEach(([n, d]) => { tone(a, f[n]!, t, d * beat * 0.95, "triangle", 0.35); t += d * beat; });
  } },
];

export function Geluiden({ data, update }: WidgetProps) {
  const vol = typeof data.volume === "number" ? data.volume : 0.7;
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-3 gap-2 sm:grid-cols-4">
        {SOUNDS.map((s) => (
          <button key={s.id} onClick={() => { try { s.play(audio(vol)); } catch { /* geen audio */ } }}
            className="flex flex-col items-center justify-center gap-1 rounded-xl bg-muted p-1 text-center transition hover:bg-muted/70 active:scale-95">
            <span className="text-2xl leading-none">{s.emoji}</span>
            <span className="text-xs font-semibold text-foreground">{s.label}</span>
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <label className="flex flex-1 items-center gap-2 text-sm text-muted-foreground">
          Volume
          <input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => update({ volume: Number(e.target.value) })} className="flex-1 accent-[var(--primary)]" aria-label="Volume" />
        </label>
        <button onClick={stopAll} className={cn("rounded-lg bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground active:scale-95")}>
          <Square className="mr-1 inline h-3.5 w-3.5" />Stop
        </button>
      </div>
    </div>
  );
}
