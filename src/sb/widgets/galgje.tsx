import { useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, Play, RotateCcw, Shuffle, Lightbulb } from "lucide-react";
import type { WidgetProps } from "../registry";
import { playSound } from "../audio";
import { cn } from "@/lib/utils";

export const MAX_FOUTEN = 8;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const BALLON = ["#EE257D", "#F08A24", "#E5B800", "#22A06B", "#0EA5A4", "#00447C", "#7C5CFF", "#E5484D"];

export const WOORDENLIJSTEN: Record<string, string[]> = {
  School: ["SCHRIFT", "LINIAAL", "DIGIBORD", "PROEFWERK", "HUISWERK", "MENTOR", "AGENDA", "ROOSTER", "KANTINE", "GYMZAAL"],
  Dieren: ["OLIFANT", "GIRAFFE", "PINGUIN", "KROKODIL", "VLINDER", "EEKHOORN", "DOLFIJN", "SCHILDPAD", "NIJLPAARD", "KANGOEROE"],
  Aardrijkskunde: ["AMSTERDAM", "ROTTERDAM", "VULKAAN", "WOESTIJN", "EVENAAR", "RIVIER", "CONTINENT", "AARDBEVING", "KLIMAAT", "OCEAAN"],
  Wetenschap: ["ZWAARTEKRACHT", "MOLECUUL", "ELEKTRICITEIT", "MAGNEET", "PLANEET", "ENERGIE", "BACTERIE", "TELESCOOP", "ATOOM", "ZUURSTOF"],
  Economie: ["INFLATIE", "BEGROTING", "BELASTING", "SALARIS", "SPAARREKENING", "VRAAG", "AANBOD", "WINST", "LENING", "BEGRIP"],
};

/** Normaliseer: hoofdletters, accenten weg, alleen A-Z, spaties en streepjes. */
export function normaliseerWoord(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z \-]/g, "").replace(/\s+/g, " ").trim().slice(0, 30);
}

export function galgjeStatus(woord: string, geraden: string[]) {
  const letters = new Set(woord.replace(/[^A-Z]/g, "").split(""));
  const fouten = geraden.filter((l) => !letters.has(l)).length;
  const gewonnen = letters.size > 0 && [...letters].every((l) => geraden.includes(l));
  const verloren = !gewonnen && fouten >= MAX_FOUTEN;
  return { fouten, gewonnen, verloren };
}

export function Galgje({ data, update }: WidgetProps) {
  const woord: string = data.woord ?? "";
  const geraden: string[] = Array.isArray(data.geraden) ? data.geraden : [];
  const [invoer, setInvoer] = useState("");
  const [toon, setToon] = useState(false);
  const [lijst, setLijst] = useState<string>("School");
  const [schud, setSchud] = useState<string | null>(null);
  const { fouten, gewonnen, verloren } = galgjeStatus(woord, geraden);
  const klaar = gewonnen || verloren;

  const start = (w: string, hint = "") => {
    const n = normaliseerWoord(w);
    if (!n.replace(/[^A-Z]/g, "")) return;
    update({ woord: n, geraden: [], hint });
    setInvoer("");
  };
  const willekeurig = () => {
    const l = WOORDENLIJSTEN[lijst] ?? [];
    start(l[Math.floor(Math.random() * l.length)] ?? "", lijst);
  };

  const raad = (l: string) => {
    if (!woord || klaar || geraden.includes(l)) return;
    const nieuw = [...geraden, l];
    update({ geraden: nieuw });
    const s = galgjeStatus(woord, nieuw);
    if (woord.includes(l)) playSound(s.gewonnen ? "tada" : "goed", 0.5);
    else { setSchud(l); setTimeout(() => setSchud(null), 450); playSound(s.verloren ? "jammer" : "boing", 0.5); }
    if (s.gewonnen) setTimeout(() => playSound("applaus", 0.6), 600);
  };

  // Fysiek toetsenbord van de docent
  useEffect(() => {
    if (!woord) return;
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input,textarea,[contenteditable]")) return;
      const k = e.key.toUpperCase();
      if (/^[A-Z]$/.test(k)) raad(k);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const woorden = useMemo(() => woord.split(" "), [woord]);

  if (!woord) {
    return (
      <div className="flex h-full flex-col gap-3 overflow-auto p-4">
        <div className="text-center">
          <div className="text-4xl">🎈</div>
          <h3 className="text-lg font-black text-primary">Raad het woord</h3>
          <p className="text-xs text-muted-foreground">Typ een geheim woord — de klas ziet het niet.</p>
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); start(invoer); }}>
          <div className="relative flex-1">
            <input type={toon ? "text" : "password"} value={invoer} onChange={(e) => setInvoer(e.target.value)} placeholder="Geheim woord…" aria-label="Geheim woord" autoComplete="off"
              className="sb-selectable w-full rounded-xl border-2 bg-background px-3 py-2 pr-10 text-base font-bold tracking-widest outline-none focus:border-primary" />
            <button type="button" onClick={() => setToon(!toon)} aria-label={toon ? "Verberg woord" : "Toon woord"} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              {toon ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <button type="submit" className="sb-key flex items-center gap-1 rounded-xl bg-primary px-4 font-bold text-primary-foreground"><Play className="h-4 w-4" /> Start</button>
        </form>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground"><span className="h-px flex-1 bg-border" />of kies een thema<span className="h-px flex-1 bg-border" /></div>
        <div className="flex flex-wrap justify-center gap-1.5">
          {Object.keys(WOORDENLIJSTEN).map((k) => (
            <button key={k} onClick={() => setLijst(k)} aria-pressed={lijst === k}
              className={cn("rounded-full border px-3 py-1 text-sm font-semibold transition", lijst === k ? "border-primary bg-primary text-primary-foreground" : "bg-muted hover:bg-secondary")}>{k}</button>
          ))}
        </div>
        <button onClick={willekeurig} className="sb-key mx-auto flex items-center gap-2 rounded-xl bg-accent px-5 py-2 font-bold text-accent-foreground"><Shuffle className="h-4 w-4" /> Willekeurig woord</button>
      </div>
    );
  }

  return (
    <div className="relative flex h-full flex-col gap-2 overflow-hidden p-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-semibold text-muted-foreground">
          {data.hint ? <><Lightbulb className="h-3 w-3" /> {data.hint}</> : `${woord.replace(/[^A-Z]/g, "").length} letters`}
        </span>
        <span className="font-bold" style={{ color: fouten >= 6 ? "#E5484D" : undefined }}>{MAX_FOUTEN - fouten} ballonnen over</span>
      </div>

      {/* Ballonvaarder */}
      <div className="sb-sky relative min-h-0 flex-1 overflow-hidden rounded-2xl">
        <svg viewBox="0 0 200 120" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid meet">
          <g className="sb-cloud"><ellipse cx="30" cy="104" rx="22" ry="8" fill="white" opacity="0.9" /><ellipse cx="45" cy="100" rx="14" ry="8" fill="white" opacity="0.9" /></g>
          <g className="sb-cloud2"><ellipse cx="170" cy="30" rx="18" ry="6" fill="white" opacity="0.8" /><ellipse cx="160" cy="27" rx="10" ry="6" fill="white" opacity="0.8" /></g>
          <g style={{ transform: `translateY(${verloren ? 34 : fouten * 2.5}px)`, transition: "transform 0.9s cubic-bezier(.4,1.6,.5,1)" }}>
            <g className={cn(!verloren && "sb-float")}>
              {BALLON.map((c, i) => {
                const x = 72 + (i % 4) * 18 + (i >= 4 ? 9 : 0);
                const y = i >= 4 ? 30 : 16;
                const weg = i < fouten;
                return (
                  <g key={i}>
                    {!weg && <line x1={x} y1={y + 10} x2="100" y2="72" stroke="#64748b" strokeWidth="0.5" />}
                    <g className={weg ? "sb-burst" : undefined} style={{ transformOrigin: `${x}px ${y}px` }}>
                      <ellipse cx={x} cy={y} rx="8" ry="10" fill={c} />
                      <ellipse cx={x - 3} cy={y - 4} rx="2" ry="3" fill="white" opacity="0.55" />
                      <path d={`M${x - 1.5} ${y + 10} l1.5 2 l1.5 -2z`} fill={c} />
                    </g>
                  </g>
                );
              })}
              <path d="M88 72 h24 l-3 14 h-18z" fill="#B7793F" stroke="#7A4A1E" strokeWidth="1" />
              <path d="M89 76 h22 M90 81 h20" stroke="#7A4A1E" strokeWidth="0.6" />
              <circle cx="100" cy="67" r="4" fill="#FFD7B5" />
              <text x="100" y="69" textAnchor="middle" fontSize="5">{verloren ? "😵" : gewonnen ? "😄" : fouten >= 6 ? "😰" : "🙂"}</text>
            </g>
          </g>
        </svg>
        {klaar && (
          <div className="sb-pop absolute inset-x-0 top-2 mx-auto w-fit rounded-full px-4 py-1 text-lg font-black text-primary-foreground shadow-lg" style={{ background: gewonnen ? "#22A06B" : "#F08A24" }}>
            {gewonnen ? "🎉 Goed geraden!" : "Helaas, bijna!"}
          </div>
        )}
        {gewonnen && (
          <div className="pointer-events-none absolute inset-0">
            {Array.from({ length: 40 }, (_, i) => (
              <span key={i} className="sb-confetti absolute top-0 block h-2.5 w-1.5 rounded-sm"
                style={{ left: `${(i * 37) % 100}%`, background: BALLON[i % BALLON.length], animationDelay: `${(i % 10) * 0.08}s` }} />
            ))}
          </div>
        )}
      </div>

      {/* Lettertegels */}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5">
        {woorden.map((w, wi) => (
          <div key={wi} className="flex gap-1">
            {w.split("").map((l, i) => {
              const open = l === "-" || geraden.includes(l) || verloren;
              return (
                <div key={i} className="sb-tile-wrap" style={{ width: `min(7cqw, 9.5cqh, 5.6rem, ${84 / w.length}cqw)`, height: `min(9cqw, 12cqh, 7rem, ${106 / w.length}cqw)` }}>
                  <div className={cn("sb-tile", open && "sb-tile-open")}>
                    <div className="sb-tile-face sb-tile-back" />
                    <div className={cn("sb-tile-face sb-tile-front text-[clamp(0.8rem,min(5cqw,7cqh),4rem)]", verloren && !geraden.includes(l) && "text-destructive")}>{l}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Toetsenbord */}
      <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1">
        {LETTERS.map((l) => {
          const g = geraden.includes(l);
          const goed = g && woord.includes(l);
          return (
            <button key={l} onClick={() => raad(l)} disabled={g || klaar} aria-label={`Letter ${l}`}
              className={cn("sb-key relative aspect-square rounded-lg text-[clamp(0.75rem,min(3cqw,4cqh),2.4rem)] font-black",
                !g && "bg-card text-primary", goed && "sb-key-good", g && !goed && "sb-key-bad", schud === l && "sb-wiggle", klaar && !g && "opacity-50")}>
              {l}
            </button>
          );
        })}
      </div>

      <div className="flex justify-center gap-2">
        <button onClick={() => update({ woord: "", geraden: [], hint: "" })} className="flex items-center gap-1 rounded-lg bg-muted px-3 py-1 text-sm font-semibold hover:bg-secondary"><RotateCcw className="h-3.5 w-3.5" /> Nieuw woord</button>
        {data.hint && WOORDENLIJSTEN[data.hint] && (
          <button onClick={() => { const l = WOORDENLIJSTEN[data.hint] ?? []; start(l[Math.floor(Math.random() * l.length)] ?? "", data.hint); }} className="flex items-center gap-1 rounded-lg bg-muted px-3 py-1 text-sm font-semibold hover:bg-secondary"><Shuffle className="h-3.5 w-3.5" /> Volgende</button>
        )}
      </div>
    </div>
  );
}
