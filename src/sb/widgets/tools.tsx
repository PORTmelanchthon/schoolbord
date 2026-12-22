import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import { Shuffle, RotateCcw, Maximize2, Check } from "lucide-react";
import { useInstellen } from "../instellen";
import type { WidgetProps } from "../registry";
import { randInt } from "../hooks";
import { cn } from "@/lib/utils";

const btn = "rounded-lg px-3 py-2 text-sm font-semibold transition active:scale-95 bg-muted hover:bg-muted/70";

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
  const [edit, setEdit] = useInstellen(!data.names.trim());
  const [rol, setRol] = useState<string[] | null>(null);
  const [melding, setMelding] = useState<string | null>(null);
  const all: string[] = data.names.split(/[\r\n\t;]+/).map((n: string) => n.trim()).filter(Boolean);
  const pool = data.skip ? all.filter((n) => !data.drawn.includes(n)) : all;
  const kies = () => {
    if (!pool.length || rol) return;
    const pick = pool[randInt(pool.length)]!;
    // De namen rollen voorbij en stoppen bij de gekozen leerling.
    setRol([...(data.current ? [data.current as string] : ["?"]), ...Array.from({ length: 16 }, () => all[randInt(all.length)]!), pick]);
    setTimeout(() => {
      setRol(null);
      update({ current: pick, drawn: data.skip ? [...data.drawn, pick] : data.drawn });
    }, 1700);
  };
  if (edit) {
    return (
      <div className="flex h-full flex-col gap-2 p-3">
        <p className="text-sm text-muted-foreground">Eén naam per regel (plakken uit Excel of Magister werkt). De lijst blijft bij deze klas bewaard, op dit apparaat.</p>
        <textarea className="sb-selectable flex-1 resize-none rounded-lg border bg-background p-2 text-sm outline-none focus:ring-2 focus:ring-ring" value={data.names} onChange={(e) => update({ names: e.target.value, drawn: [] })} placeholder={"Anna\nBram\nCem"} />
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" className="h-4 w-4" checked={data.skip} onChange={(e) => update({ skip: e.target.checked, drawn: [] })} />
          Getrokken namen overslaan
        </label>
        <button className={cn(btn, "bg-primary text-primary-foreground")} onClick={() => {
          const r = cleanNames(data.names);
          if (r.text !== data.names) update({ names: r.text, drawn: [] });
          setMelding(namenMelding(r.dubbel, r.leeg));
          setEdit(false);
        }}><Check className="mr-1 inline h-4 w-4" />Klaar ({new Set(all.map((n) => n.toLowerCase())).size} namen)</button>
      </div>
    );
  }
  const naam = (n: string) => <div className="nk-naam" style={{ "--len": Math.max(6, n.length) } as React.CSSProperties}>{n}</div>;
  const geweest = all.length - pool.length;
  return (
    <div className="nk">
      <div className={cn("nk-podium", !rol && data.current && "nk-gekozen")}>
        {rol
          ? <div className="nk-rol" aria-hidden style={{ "--n": rol.length - 1 } as React.CSSProperties}>{rol.map((n, i) => <div key={i} className="nk-regel">{naam(n)}</div>)}</div>
          : <div key={data.drawn.length + (data.current ?? "")} className="nk-regel" role="status">{naam(data.current ?? "Wie is er aan de beurt?")}</div>}
        {!rol && data.current && data.drawn.length > 0 && <div key={data.drawn.length} aria-hidden className="nk-snippers">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ "--h": `${i * 20}deg`, "--d": `${28 + (i * 13) % 20}cqmin` } as React.CSSProperties} />)}</div>}
      </div>
      {melding && <button onClick={() => setMelding(null)} className="nk-melding" role="status">{melding} ✕</button>}
      {data.skip && (
        <div className="nk-stand">
          <div className="nk-meter" aria-hidden><i style={{ width: `${all.length ? (geweest / all.length) * 100 : 0}%` }} /></div>
          <span>{pool.length ? `${geweest} van ${all.length} geweest` : "Iedereen is geweest"}</span>
        </div>
      )}
      <div className="nk-knoppen">
        <button className="nk-kies" disabled={!pool.length || !!rol} onClick={kies}><Shuffle /><span>Kies een leerling</span></button>
        {data.skip && <button className="nk-opnieuw" aria-label="Opnieuw beginnen" title="Opnieuw beginnen" disabled={!!rol} onClick={() => update({ drawn: [], current: null })}><RotateCcw /></button>}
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
