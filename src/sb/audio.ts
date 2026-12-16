/**
 * Hifi-geluidsmotor voor Schoolbord: alles wordt live in de browser gesynthetiseerd
 * (geen bestanden, geen internet). Keten: bronnen → droog + galm → compressor → uit.
 */
let ctx: AudioContext | null = null;
let bus: { input: GainNode; reverb: GainNode; master: GainNode } | null = null;
let noiseBuf: AudioBuffer | null = null;

function impulse(c: AudioContext, seconds = 2.2, decay = 3) {
  const len = Math.floor(c.sampleRate * seconds);
  const b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return b;
}

function getBus(vol: number) {
  ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  const c = ctx;
  if (c.state === "suspended") void c.resume();
  if (!bus) {
    const master = c.createGain();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.25;
    const input = c.createGain();
    const reverb = c.createGain();
    const conv = c.createConvolver(); conv.buffer = impulse(c);
    const wet = c.createGain(); wet.gain.value = 0.35;
    input.connect(master);
    reverb.connect(conv).connect(wet).connect(master);
    master.connect(comp).connect(c.destination);
    bus = { input, reverb, master };
  }
  bus.master.gain.value = vol;
  if (!noiseBuf) {
    const len = c.sampleRate * 3; noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  return { c, bus, noise: noiseBuf };
}

export function stopAll() {
  if (!bus) return;
  const old = bus; bus = null;
  try { old.master.disconnect(); } catch { /* al los */ }
}

type Ctx = ReturnType<typeof getBus>;

/** Verbindt een knoop met droog signaal en (optioneel) galm. */
function out(a: Ctx, node: AudioNode, wet = 0.3) {
  node.connect(a.bus.input);
  if (wet > 0) { const g = a.c.createGain(); g.gain.value = wet; node.connect(g).connect(a.bus.reverb); }
}

function env(a: Ctx, t: number, peak: number, att: number, dec: number) {
  const g = a.c.createGain(), s = a.c.currentTime + t;
  g.gain.setValueAtTime(0.0001, s);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), s + att);
  g.gain.exponentialRampToValueAtTime(0.0001, s + att + dec);
  return g;
}

function osc(a: Ctx, type: OscillatorType, f: number, t: number, len: number, detune = 0) {
  const o = a.c.createOscillator(), s = a.c.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, s); o.detune.value = detune;
  o.start(s); o.stop(s + len + 0.1);
  return o;
}

function noise(a: Ctx, t: number, len: number) {
  const src = a.c.createBufferSource(), s = a.c.currentTime + t;
  src.buffer = a.noise; src.start(s, Math.random() * 2, len + 0.1);
  return src;
}

function filt(a: Ctx, type: BiquadFilterType, f: number, q = 0.7) {
  const b = a.c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b;
}

/** Klokachtige toon met niet-harmonische boventonen. */
function bell(a: Ctx, f: number, t: number, v: number, len = 3) {
  [[1, 1, 1], [2.756, 0.45, 0.6], [5.404, 0.25, 0.35], [8.933, 0.12, 0.2], [0.5, 0.2, 1.2]].forEach(([r, g, d]) => {
    const o = osc(a, "sine", f * r!, t, len * d!); const e = env(a, t, v * g!, 0.004, len * d!);
    o.connect(e); out(a, e, 0.4);
  });
}

/** Mallet (marimba/speeldoos). */
function mallet(a: Ctx, f: number, t: number, v: number, len = 1.2, bright = 4) {
  const o1 = osc(a, "sine", f, t, len), e1 = env(a, t, v, 0.003, len);
  const o2 = osc(a, "sine", f * bright, t, len * 0.25), e2 = env(a, t, v * 0.25, 0.002, len * 0.2);
  o1.connect(e1); o2.connect(e2); out(a, e1, 0.35); out(a, e2, 0.35);
}

/** Warme koperklank: twee ontstemde zaagtanden door een openend laagdoorlaatfilter + vibrato. */
function brass(a: Ctx, f: number, t: number, len: number, v = 0.25, bend?: number) {
  const s = a.c.currentTime + t;
  const lp = filt(a, "lowpass", 400, 2);
  lp.frequency.setValueAtTime(300, s);
  lp.frequency.linearRampToValueAtTime(f * 6, s + 0.08);
  lp.frequency.exponentialRampToValueAtTime(f * 3, s + len);
  const g = a.c.createGain();
  g.gain.setValueAtTime(0.0001, s);
  g.gain.exponentialRampToValueAtTime(v, s + 0.04);
  g.gain.setValueAtTime(v * 0.8, s + Math.max(0.05, len - 0.12));
  g.gain.exponentialRampToValueAtTime(0.0001, s + len);
  const vib = a.c.createOscillator(), vg = a.c.createGain();
  vib.frequency.value = 5.5; vg.gain.setValueAtTime(0, s); vg.gain.linearRampToValueAtTime(f * 0.012, s + Math.min(0.4, len));
  vib.connect(vg); vib.start(s); vib.stop(s + len + 0.1);
  [-7, 7].forEach((dt) => {
    const o = osc(a, "sawtooth", f, t, len, dt);
    if (bend) o.frequency.exponentialRampToValueAtTime(bend, s + len);
    vg.connect(o.frequency); o.connect(lp);
  });
  lp.connect(g); out(a, g, 0.3);
}

function clap(a: Ctx, t: number, v: number) {
  const n = noise(a, t, 0.08), bp = filt(a, "bandpass", 900 + Math.random() * 1600, 1.2), e = env(a, t, v, 0.001, 0.03 + Math.random() * 0.04);
  n.connect(bp).connect(e); out(a, e, 0.5);
}

function snare(a: Ctx, t: number, v: number) {
  const n = noise(a, t, 0.15), hp = filt(a, "highpass", 1800), e = env(a, t, v, 0.001, 0.09);
  n.connect(hp).connect(e); out(a, e, 0.25);
  const o = osc(a, "triangle", 210, t, 0.1), e2 = env(a, t, v * 0.5, 0.001, 0.06); o.connect(e2); out(a, e2, 0.1);
}

function kick(a: Ctx, t: number, v: number) {
  const o = osc(a, "sine", 140, t, 0.5); o.frequency.exponentialRampToValueAtTime(45, a.c.currentTime + t + 0.3);
  const e = env(a, t, v, 0.002, 0.45); o.connect(e); out(a, e, 0.1);
}

function cymbal(a: Ctx, t: number, v: number, len = 2.5) {
  const n = noise(a, t, len), hp = filt(a, "highpass", 5500), e = env(a, t, v, 0.002, len);
  n.connect(hp).connect(e); out(a, e, 0.5);
}

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Hz

export interface SoundDef { id: string; label: string; emoji: string; kleur: string; groep: "Orde" | "Feest" | "Humor"; play: (a: Ctx) => void }

export const SOUNDS: SoundDef[] = [
  { id: "stilte", label: "Ssssst!", emoji: "🤫", kleur: "#00447C", groep: "Orde", play: (a) => {
    const s = a.c.currentTime, n = noise(a, 0, 2.4);
    const hp = filt(a, "highpass", 2500), bp = filt(a, "bandpass", 5200, 1.4), g = a.c.createGain();
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.5, s + 0.35);
    g.gain.linearRampToValueAtTime(0.42, s + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, s + 2.3);
    bp.frequency.setValueAtTime(4800, s); bp.frequency.linearRampToValueAtTime(5600, s + 2.2);
    n.connect(hp).connect(bp).connect(g); out(a, g, 0.15);
  } },
  { id: "bel", label: "Bel", emoji: "🛎️", kleur: "#E5B800", groep: "Orde", play: (a) => { bell(a, 1046, 0, 0.35, 2.5); bell(a, 1046, 0.35, 0.28, 2.5); } },
  { id: "gong", label: "Klankschaal", emoji: "🧘", kleur: "#7C5CFF", groep: "Orde", play: (a) => {
    [[1, 0.45, 6], [2.71, 0.2, 4.5], [4.95, 0.1, 3], [1.003, 0.35, 6]].forEach(([r, v, d]) => {
      const o = osc(a, "sine", 196 * r!, 0, d!), e = env(a, 0, v!, 0.01, d!); o.connect(e); out(a, e, 0.5);
    });
  } },
  { id: "aandacht", label: "Aandacht", emoji: "🎶", kleur: "#0EA5A4", groep: "Orde", play: (a) => {
    [72, 76, 79, 84].forEach((n, i) => mallet(a, NOTE(n), i * 0.22, 0.4, 1.4));
  } },
  { id: "tik", label: "Tik-tak", emoji: "⏰", kleur: "#475569", groep: "Orde", play: (a) => {
    for (let i = 0; i < 8; i++) {
      const t = i * 0.5, f = i % 2 ? 1250 : 1750;
      const o = osc(a, "sine", f, t, 0.08), e = env(a, t, 0.35, 0.001, 0.05); o.connect(e); out(a, e, 0.2);
      const n = noise(a, t, 0.02), bp = filt(a, "bandpass", f * 2, 4), e2 = env(a, t, 0.25, 0.001, 0.015); n.connect(bp).connect(e2); out(a, e2, 0.1);
    }
  } },
  { id: "applaus", label: "Applaus", emoji: "👏", kleur: "#F08A24", groep: "Feest", play: (a) => {
    const len = 4;
    for (let i = 0; i < 320; i++) {
      const t = Math.random() * len, x = t / len;
      const dens = Math.min(1, x * 6) * Math.min(1, (1 - x) * 2.5);
      if (Math.random() < dens) clap(a, t, 0.08 + Math.random() * 0.12);
    }
    const n = noise(a, 0, len), bp = filt(a, "bandpass", 1500, 0.5), e = env(a, 0, 0.06, 0.6, len - 0.6); n.connect(bp).connect(e); out(a, e, 0.4);
  } },
  { id: "goed", label: "Goed zo!", emoji: "✅", kleur: "#22A06B", groep: "Feest", play: (a) => {
    [72, 76, 79, 84].forEach((n, i) => mallet(a, NOTE(n), i * 0.09, 0.38, i === 3 ? 1.6 : 0.6));
    bell(a, NOTE(96), 0.36, 0.06, 1.5);
  } },
  { id: "tada", label: "Ta-da!", emoji: "🎉", kleur: "#EE257D", groep: "Feest", play: (a) => {
    brass(a, NOTE(67), 0, 0.14, 0.18); brass(a, NOTE(67), 0.16, 0.12, 0.18);
    [60, 64, 67, 72].forEach((n) => brass(a, NOTE(n), 0.32, 1.5, 0.12));
    cymbal(a, 0.32, 0.12, 2.2); kick(a, 0.32, 0.5);
  } },
  { id: "tromgeroffel", label: "Tromgeroffel", emoji: "🥁", kleur: "#E5484D", groep: "Feest", play: (a) => {
    const len = 2.2, hits = 60;
    for (let i = 0; i < hits; i++) snare(a, (i / hits) * len, 0.08 + (i / hits) * 0.3);
    kick(a, len, 0.9); cymbal(a, len, 0.35, 2.8);
  } },
  { id: "verjaardag", label: "Lang zal ze leven", emoji: "🎂", kleur: "#EE257D", groep: "Feest", play: (a) => playBirthday(a) },
  { id: "fout", label: "Fout", emoji: "❌", kleur: "#E5484D", groep: "Humor", play: (a) => {
    [[0, 0.3], [0.36, 0.6]].forEach(([t, d]) => {
      const lp = filt(a, "lowpass", 900, 3), e = env(a, t!, 0.3, 0.01, d!);
      [-10, 10].forEach((dt) => osc(a, "sawtooth", 150, t!, d!, dt).connect(lp));
      osc(a, "square", 75, t!, d!).connect(lp); lp.connect(e); out(a, e, 0.15);
    });
  } },
  { id: "jammer", label: "Wah wah", emoji: "🎺", kleur: "#7C5CFF", groep: "Humor", play: (a) => {
    [[67, 0], [66, 0.5], [65, 1.0]].forEach(([n, t]) => brass(a, NOTE(n!), t!, 0.48, 0.22));
    brass(a, NOTE(64), 1.5, 1.6, 0.22, NOTE(62));
  } },
  { id: "badum", label: "Ba-dum-tss", emoji: "🥁", kleur: "#F59E0B", groep: "Humor", play: (a) => {
    snare(a, 0, 0.35); kick(a, 0.18, 0.7); snare(a, 0.36, 0.3); kick(a, 0.36, 0.5); cymbal(a, 0.55, 0.25, 1.6);
  } },
  { id: "boing", label: "Boing", emoji: "🤪", kleur: "#0EA5A4", groep: "Humor", play: (a) => {
    const s = a.c.currentTime, o = osc(a, "sine", 110, 0, 0.9); o.frequency.exponentialRampToValueAtTime(520, s + 0.15); o.frequency.exponentialRampToValueAtTime(380, s + 0.9);
    const lfo = a.c.createOscillator(), lg = a.c.createGain(); lfo.frequency.value = 14;
    lg.gain.setValueAtTime(80, s); lg.gain.exponentialRampToValueAtTime(1, s + 0.9); lfo.connect(lg).connect(o.frequency); lfo.start(s); lfo.stop(s + 1);
    const e = env(a, 0, 0.45, 0.005, 0.85); o.connect(e); out(a, e, 0.2);
  } },
  { id: "krekels", label: "Krekels", emoji: "🦗", kleur: "#22A06B", groep: "Humor", play: (a) => {
    for (let c = 0; c < 6; c++) for (let p = 0; p < 4; p++) {
      const t = c * 0.55 + p * 0.045, o = osc(a, "sine", 4300 + (c % 2) * 150, t, 0.04), e = env(a, t, 0.12, 0.003, 0.03); o.connect(e); out(a, e, 0.5);
    }
  } },
];

/** Volledige "Lang zal ze leven"-melodie (speeldoos met baslijn). */
function playBirthday(a: Ctx) {
  // [midi, tellen] — Lang zal ze le-ven (3x), in de glo-ri-a, hieperdepiep hoera
  const mel: [number, number][] = [
    [67, 1], [67, 1], [67, 1], [64, 2], [67, 0.5], [69, 0.5], [67, 1], [65, 1], [64, 1], [62, 3],
    [65, 1], [65, 1], [65, 1], [62, 2], [65, 0.5], [67, 0.5], [65, 1], [64, 1], [62, 1], [60, 3],
    [67, 1], [67, 1], [67, 1], [72, 2], [71, 1], [69, 1], [67, 1], [65, 1], [64, 3],
    [65, 1], [64, 1], [62, 1], [60, 4],
  ];
  const beat = 0.36; let t = 0;
  mel.forEach(([n, d], i) => {
    mallet(a, NOTE(n), t, 0.32, Math.max(0.6, d * beat * 1.6), 3);
    if (i % 3 === 0) mallet(a, NOTE(n - 24), t, 0.16, d * beat * 2, 2);
    t += d * beat;
  });
  cymbal(a, t, 0.1, 2); bell(a, NOTE(84), t, 0.12, 2);
}

export function playSound(id: string, vol = 0.7) {
  const s = SOUNDS.find((x) => x.id === id);
  if (!s) return;
  try { s.play(getBus(vol)); } catch { /* geen audio beschikbaar */ }
}

/** Pianoachtige toon (boventonen die verschillend snel uitsterven, zachte hamertik). */
export function speelToon(freq: number, vol = 0.6) {
  try {
    const a = getBus(vol);
    const lang = Math.max(1.2, 2.6 - Math.log2(freq / 130) * 0.5);
    [[1, 0.5], [2, 0.22], [3, 0.1], [4, 0.05], [5, 0.025]].forEach(([k = 1, amp = 0], i) => {
      const g = env(a, 0, amp, 0.006, lang / (1 + i * 0.7));
      osc(a, i ? "sine" : "triangle", freq * k, 0, lang, i ? 1.5 * i : 0).connect(g);
      out(a, g, 0.18);
    });
    const tik = env(a, 0, 0.04, 0.002, 0.05);
    noise(a, 0, 0.06).connect(filt(a, "bandpass", Math.min(6000, freq * 6), 1.2)).connect(tik);
    out(a, tik, 0);
  } catch { /* geen audio beschikbaar */ }
}
