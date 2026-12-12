import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import { Minus, Plus, Shuffle, RotateCcw, Maximize2, Pencil, Check } from "lucide-react";
import type { WidgetProps } from "../registry";
import { randInt } from "../hooks";
import { evaluate, formatResult } from "../calc";
import { cn } from "@/lib/utils";

const btn = "rounded-lg px-3 py-2 text-sm font-semibold transition active:scale-95 bg-muted hover:bg-muted/70";

/* ---------------- Dobbelstenen ---------------- */
const MODES: Record<string, { label: string; faces: string[] }> = {
  ogen: { label: "Ogen (1–6)", faces: ["1", "2", "3", "4", "5", "6"] },
  cijfers: { label: "Cijfers 1–10", faces: Array.from({ length: 10 }, (_, i) => String(i + 1)) },
  af: { label: "Letters A–F", faces: "ABCDEF".split("") },
  az: { label: "Letters A–Z", faces: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("") },
};
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
};
function Die({ face, mode, rolling }: { face: string; mode: string; rolling: boolean }) {
  return (
    <div className={cn("sb-die flex aspect-square w-[clamp(4rem,min(22cqw,45cqh),18rem)] items-center justify-center rounded-[22%]", rolling ? "sb-roll" : "sb-pop")}>
      {mode === "ogen" ? (
        <svg viewBox="0 0 100 100" className="h-full w-full p-1">
          {PIPS[Number(face)]?.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="9" fill="var(--foreground)" stroke="oklch(0 0 0 / 0.25)" strokeWidth="1.5" />)}
        </svg>
      ) : (
        <span className="text-[clamp(2rem,min(12cqw,24cqh),9rem)] font-bold text-foreground">{face}</span>
      )}
    </div>
  );
}
export function Dobbelstenen({ data, update }: WidgetProps) {
  const mode = MODES[data.mode] ? data.mode : "ogen";
  const faces = MODES[mode]!.faces;
  const [rolling, setRolling] = useState(false);
  const [shown, setShown] = useState<string[]>(data.values);
  useEffect(() => { if (!rolling) setShown(data.values); }, [data.values, rolling]);
  const values: string[] = Array.from({ length: data.count }, (_, i) => shown[i] ?? faces[0]!);
  const roll = () => {
    if (rolling) return;
    setRolling(true);
    const id = setInterval(() => setShown(Array.from({ length: data.count }, () => faces[randInt(faces.length)]!)), 80);
    setTimeout(() => {
      clearInterval(id);
      const final = Array.from({ length: data.count }, () => faces[randInt(faces.length)]!);
      update({ values: final });
      setShown(final);
      setRolling(false);
    }, 800);
  };
  const numeric = mode === "ogen" || mode === "cijfers";
  const total = values.reduce((a, v) => a + Number(v), 0);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-3">
      <div className="flex flex-wrap justify-center gap-3">
        {values.map((v, i) => <Die key={i} face={v} mode={mode} rolling={rolling} />)}
      </div>
      {numeric && data.count > 1 && !rolling && <div className="text-lg font-semibold text-foreground">Totaal: {total}</div>}
      <div className="flex items-center gap-2">
        <button className={btn} aria-label="Minder stenen" disabled={data.count <= 1} onClick={() => update({ count: data.count - 1 })}><Minus className="h-4 w-4" /></button>
        <button className={cn(btn, "bg-primary px-6 text-primary-foreground hover:bg-primary/90")} onClick={roll}>Gooien</button>
        <button className={btn} aria-label="Meer stenen" disabled={data.count >= 6} onClick={() => update({ count: data.count + 1 })}><Plus className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
export function DobbelSettings({ data, update }: WidgetProps) {
  return (
    <div className="grid grid-cols-2 gap-1">
      {Object.entries(MODES).map(([k, m]) => (
        <button key={k} onClick={() => update({ mode: k, values: [] })} className={cn("rounded px-2 py-1 text-sm", data.mode === k ? "bg-primary text-primary-foreground" : "bg-muted")}>{m.label}</button>
      ))}
    </div>
  );
}

/* ---------------- Namenkiezer ---------------- */
/** Haalt lege regels en dubbele namen (hoofdletterongevoelig) weg; eerste schrijfwijze blijft. */
export function cleanNames(raw: string) {
  const lines = raw.split(/\r?\n/);
  const seen = new Set<string>();
  const out: string[] = [];
  let dubbel = 0, leeg = 0;
  for (const l of lines.flatMap((x) => x.split(/[\t;]+/))) {
    const n = l.trim();
    if (!n) { leeg++; continue; }
    const k = n.toLocaleLowerCase("nl");
    if (seen.has(k)) { dubbel++; continue; }
    seen.add(k); out.push(n);
  }
  return { text: out.join("\n"), dubbel, leeg };
}
export function namenMelding(dubbel: number, leeg: number): string | null {
  const d = dubbel ? `${dubbel} dubbele ${dubbel === 1 ? "naam" : "namen"} verwijderd` : "";
  const l = leeg ? `${leeg} lege ${leeg === 1 ? "regel" : "regels"} verwijderd` : "";
  return [d, l].filter(Boolean).join(", ") || null;
}
export function Namenkiezer({ data, update }: WidgetProps) {
  const [edit, setEdit] = useState(!data.names.trim());
  const [anim, setAnim] = useState<string | null>(null);
  const [melding, setMelding] = useState<string | null>(null);
  const all: string[] = data.names.split(/[\r\n\t;]+/).map((n: string) => n.trim()).filter(Boolean);
  const pool = data.skip ? all.filter((n) => !data.drawn.includes(n)) : all;
  const kies = () => {
    if (!pool.length || anim) return;
    let i = 0;
    const id = setInterval(() => setAnim(pool[randInt(pool.length)]! + "\u200b".repeat(i++ % 2)), 70);
    setTimeout(() => {
      clearInterval(id);
      setAnim(null);
      const pick = pool[randInt(pool.length)]!;
      update({ current: pick, drawn: data.skip ? [...data.drawn, pick] : data.drawn });
    }, 900);
  };
  if (edit) {
    return (
      <div className="flex h-full flex-col gap-2 p-3">
        <p className="text-sm text-muted-foreground">Eén naam per regel (plakken uit Excel of Magister werkt).</p>
        <textarea className="sb-selectable flex-1 resize-none rounded-lg border bg-background p-2 text-sm outline-none focus:ring-2 focus:ring-ring" value={data.names} onChange={(e) => update({ names: e.target.value, drawn: [] })} placeholder={"Anna\nBram\nCem"} />
        <button className={cn(btn, "bg-primary text-primary-foreground")} onClick={() => {
          const r = cleanNames(data.names);
          if (r.text !== data.names) update({ names: r.text, drawn: [] });
          setMelding(namenMelding(r.dubbel, r.leeg));
          setEdit(false);
        }}><Check className="mr-1 inline h-4 w-4" />Klaar ({new Set(all.map((n) => n.toLowerCase())).size} namen)</button>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-3 text-center">
      <div className={cn("flex min-h-[5rem] w-full items-center justify-center rounded-2xl px-4 py-3 shadow-inner transition-colors", anim ? "bg-muted" : data.current ? "bg-accent/15" : "bg-muted")}>
        <div key={anim ? "anim" : data.current ?? "leeg"} className={cn("break-words text-[clamp(1.8rem,min(11cqw,22cqh),10rem)] font-bold leading-tight", anim ? "text-muted-foreground" : data.current ? "sb-pop text-accent" : "text-muted-foreground")}>
          {anim ?? (data.current ? `🎉 ${data.current}` : "?")}
        </div>
      </div>
      {melding && <button onClick={() => setMelding(null)} className="rounded-full bg-accent/15 px-3 py-1 text-sm font-semibold text-accent" role="status">{melding} ✕</button>}
      <div className="text-sm text-muted-foreground">{data.skip ? `Nog ${pool.length} van ${all.length} over` : `${all.length} namen`}</div>
      <div className="flex flex-wrap justify-center gap-2">
        <button className={cn(btn, "bg-accent px-6 text-accent-foreground hover:bg-accent/90")} disabled={!pool.length} onClick={kies}><Shuffle className="mr-1 inline h-4 w-4" />Kies</button>
        {data.skip && <button className={btn} onClick={() => update({ drawn: [], current: null })}><RotateCcw className="mr-1 inline h-4 w-4" />Opnieuw beginnen</button>}
        <button className={btn} onClick={() => setEdit(true)}><Pencil className="mr-1 inline h-4 w-4" />Lijst</button>
      </div>
      <label className="flex items-center gap-2 text-sm text-foreground">
        <input type="checkbox" checked={data.skip} onChange={(e) => update({ skip: e.target.checked, drawn: [] })} />
        Getrokken namen overslaan
      </label>
    </div>
  );
}

/* ---------------- Calculator ---------------- */
export function Calculator({ data, update }: WidgetProps) {
  const [expr, setExpr] = useState("");
  const [res, setRes] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const press = (k: string) => {
    if (k === "C") { setExpr(""); setRes(null); return; }
    if (k === "=") {
      try { const r = formatResult(evaluate(expr, data.deg)); setRes(r); setExpr(r === "Fout" ? "" : r); } catch { setRes("Fout"); }
      return;
    }
    if (k === "⌫") { setExpr((e) => e.slice(0, -1)); return; }
    if (k === "±") { setExpr((e) => (e.startsWith("−(") && e.endsWith(")") ? e.slice(2, -1) : e ? `−(${e})` : "−")); return; }
    if (k === "x²") { setExpr((e) => `(${e})^2`); return; }
    setRes(null);
    setExpr((e) => e + (["sin", "cos", "tan", "√"].includes(k) ? k + "(" : k));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, string> = { Enter: "=", "=": "=", Escape: "C", Backspace: "⌫", "*": "×", "/": "÷", "-": "−", ".": "," };
    const k = map[e.key] ?? (/^[0-9+()%^,]$/.test(e.key) ? e.key : null);
    if (k) { e.preventDefault(); press(k); }
  };
  const basic = ["C", "±", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ",", "⌫", "="];
  const sci = ["sin", "cos", "tan", "√", "x²", "π", "(", ")"];
  return (
    <div ref={ref} tabIndex={0} onKeyDown={onKey} onPointerDown={() => ref.current?.focus()} className="sb-calc flex h-full flex-col gap-2 rounded-b-xl p-3 outline-none">
      <div className="sb-calc-screen rounded-lg px-3 py-2 text-right font-mono">
        <div className="min-h-[1.25rem] truncate text-sm opacity-70">{data.sci ? (data.deg ? "DEG" : "RAD") : ""} {res !== null ? expr : ""}</div>
        <div className="truncate text-3xl font-bold">{res ?? (expr || "0")}</div>
      </div>
      <div className="flex gap-1">
        <button className={cn("rounded px-2 py-1 text-xs font-bold", data.sci ? "bg-accent text-accent-foreground" : "bg-card/20")} onClick={() => update({ sci: !data.sci })}>SCI</button>
        {data.sci && <button className="rounded bg-card/20 px-2 py-1 text-xs font-bold" onClick={() => update({ deg: !data.deg })}>{data.deg ? "Graden" : "Radialen"}</button>}
      </div>
      {data.sci && (
        <div className="grid grid-cols-4 gap-1.5">
          {sci.map((k) => <button key={k} onClick={() => press(k)} className="sb-calc-key-fn rounded-md py-1.5 text-sm font-semibold active:scale-95">{k}</button>)}
        </div>
      )}
      <div className="grid flex-1 grid-cols-4 gap-1.5">
        {basic.map((k) => (
          <button key={k} onClick={() => press(k)} className={cn("rounded-md text-lg font-semibold active:scale-95", k === "=" ? "bg-primary text-primary-foreground" : "÷×−+".includes(k) ? "sb-calc-key-op" : k === "C" ? "sb-calc-key-c" : "sb-calc-key")}>{k}</button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- QR-code ---------------- */
export const normalizeUrl = (u: string) => {
  const t = u.trim();
  if (!t) return "";
  return /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`;
};
export function QrWidget({ data, update }: WidgetProps) {
  const [src, setSrc] = useState<string>("");
  const [big, setBig] = useState(false);
  const url = normalizeUrl(data.url);
  useEffect(() => {
    if (!url) { setSrc(""); return; }
    QRCode.toDataURL(url, { width: 1024, margin: 1, color: { dark: "#00305a", light: "#ffffff" } }).then(setSrc).catch(() => setSrc(""));
  }, [url]);
  return (
    <div className={cn("flex h-full flex-col items-center gap-2 p-3 text-center", !src && "justify-center")}>
      <input className="sb-selectable w-full max-w-sm rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" placeholder="Plak een link, bijv. school.nl" value={data.url} onChange={(e) => update({ url: e.target.value })} />
      <div className={cn("flex min-h-0 items-center justify-center", src && "w-full flex-1")}>
        {src ? <img src={src} alt={`QR-code voor ${url}`} className="h-full max-h-full w-auto rounded-lg bg-card object-contain" /> : <p className="text-sm text-muted-foreground">Vul een link in voor een QR-code.</p>}
      </div>
      {src && <button className={cn(btn, "bg-primary text-primary-foreground")} onClick={() => setBig(true)}><Maximize2 className="mr-1 inline h-4 w-4" />Groot tonen</button>}
      {big && createPortal(
        <button className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-4 bg-card p-6" onClick={() => setBig(false)} aria-label="Sluiten">
          <img src={src} alt="" className="max-h-[calc(85vh/var(--sb-zoom,1))] max-w-full object-contain" />
          <span className="text-lg font-semibold text-foreground">{url}</span>
          <span className="text-sm text-muted-foreground">Tik om te sluiten</span>
        </button>, document.body)}
    </div>
  );
}

/* ---------------- Media ---------------- */
export function parseMedia(raw: string): { kind: "youtube" | "spotify"; src: string } | null {
  let u: URL;
  try { u = new URL(normalizeUrl(raw)); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let id: string | null = null;
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else { const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]{6,})/); if (m) id = m[2] ?? null; }
  } else if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0] || null;
  if (id && /^[\w-]{6,}$/.test(id)) return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1` };
  if (host === "open.spotify.com") {
    const m = u.pathname.match(/^\/(?:intl-[a-z]+\/)?(track|playlist|album|episode|show)\/([A-Za-z0-9]+)/);
    if (m) return { kind: "spotify", src: `https://open.spotify.com/embed/${m[1]}/${m[2]}` };
  }
  return null;
}
export function Media({ data, update }: WidgetProps) {
  const parsed = data.url ? parseMedia(data.url) : null;
  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <input className="sb-selectable rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" placeholder="Plak een YouTube- of Spotify-link" value={data.url} onChange={(e) => update({ url: e.target.value, loaded: false })} />
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-lg bg-muted">
        {!data.url ? (
          <p className="p-4 text-center text-sm text-muted-foreground">Ondersteund: YouTube-video's en -shorts, Spotify-nummers, -albums en -playlists.</p>
        ) : !parsed ? (
          <p className="p-4 text-center text-sm font-medium text-destructive">Deze link herken ik niet. Gebruik een YouTube- of Spotify-link.</p>
        ) : data.loaded ? (
          <iframe src={parsed.src} title="Mediaspeler" className="h-full w-full border-0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        ) : (
          <div className="flex flex-col items-center gap-3 p-4 text-center">
            <p className="text-sm text-muted-foreground">Deze speler wordt geladen van {parsed.kind === "youtube" ? "YouTube" : "Spotify"}.</p>
            <button className={cn(btn, "bg-primary text-primary-foreground")} onClick={() => update({ loaded: true })}>Afspelen laden</button>
          </div>
        )}
      </div>
    </div>
  );
}
