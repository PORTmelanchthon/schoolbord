import { useState } from "react";
import { ArrowLeft, Play, Maximize2, ExternalLink } from "lucide-react";
import type { WidgetProps } from "../registry";
import { parseMedia } from "./tools";
import { cn } from "@/lib/utils";

/** Officiële YouTube-kanalen; de "UULF"-lijst speelt alleen lange video's (geen Shorts) af, binnen het venster. */
export const KANALEN = [
  { id: "jj", naam: "Jeugdjournaal", sub: "Nieuwste uitzending", emoji: "📺", kleur: "#E5484D", kanaal: "UC-bbHiTZGWKbsCjpzUfrk6Q" },
  { id: "op3", naam: "NOS op 3", sub: "Nieuws uitgelegd", emoji: "🔍", kleur: "#F08A24", kanaal: "UCf63l7Wp_wX7T-5ChM_Km9Q" },
  { id: "nos", naam: "NOS Nieuws", sub: "Laatste nieuws", emoji: "📰", kleur: "#00447C", kanaal: "UC5xziMuoFAOpX9mwUVhe2Jw" },
  { id: "schooltv", naam: "Schooltv", sub: "Korte lesvideo's", emoji: "🎓", kleur: "#22A06B", kanaal: "UC-qTnFGdceHsShjF2zUSAlQ" },
] as const;

export const kanaalEmbed = (kanaal: string) =>
  `https://www.youtube-nocookie.com/embed/videoseries?list=UULF${kanaal.slice(2)}&rel=0&modestbranding=1`;

/** Zet een YouTube-, Spotify- of NPO-link om naar een insluit-adres; null als het niet herkend wordt. */
export function nieuwsEmbed(raw: string): string | null {
  const s = raw.trim();
  const yt = s.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&modestbranding=1`;
  const npo = s.match(/npo(?:start)?\.nl\/.*?([A-Z]{2,5}_\d{6,})/);
  if (npo) return `https://start-player.npo.nl/embed/${npo[1]}`;
  return parseMedia(s)?.src ?? null;
}

export function Nieuws({ data, update }: WidgetProps) {
  const [link, setLink] = useState("");
  const [fout, setFout] = useState(false);
  const embed: string | null = data.embed ?? null;

  const laad = () => {
    const e = nieuwsEmbed(link);
    if (!e) { setFout(true); return; }
    setFout(false); setLink(""); update({ embed: e });
  };

  if (embed) {
    const k = KANALEN.find((c) => embed.includes(c.kanaal.slice(2)));
    const open = k ? `https://www.youtube.com/channel/${k.kanaal}/videos` : embed;
    return (
      <div className="flex h-full w-full flex-col bg-foreground">
        <div className="flex shrink-0 items-center gap-2 bg-card px-3 py-2 text-card-foreground">
          <span className="text-xl">{k?.emoji ?? "🎬"}</span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm font-semibold">Nu: {k?.naam ?? "Eigen video"}</div>
            <div className="truncate text-xs text-muted-foreground">{k ? "Hele uitzendingen, zonder Shorts" : "Ingesloten link"}</div>
          </div>
          <button aria-label="Schermvullend" title="Schermvullend" onClick={(e) => (e.currentTarget.closest("div.flex-col")?.querySelector("iframe") as HTMLIFrameElement | null)?.requestFullscreen?.()} className="rounded-md p-1.5 hover:bg-muted"><Maximize2 className="h-4 w-4" /></button>
          <a href={open} target="_blank" rel="noreferrer" aria-label="Open op YouTube" title="Open los" className="rounded-md p-1.5 hover:bg-muted"><ExternalLink className="h-4 w-4" /></a>
        </div>
        <VideoFrame key={embed} src={embed} />
        <button onClick={() => update({ embed: null })} className="flex items-center justify-center gap-1.5 bg-card py-2 text-sm font-semibold text-card-foreground hover:bg-muted">
          <ArrowLeft className="h-4 w-4" /> Andere video kiezen
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-2">
        {KANALEN.map((k) => (
          <button key={k.id} onClick={() => update({ embed: kanaalEmbed(k.kanaal) })}
            className="sb-key sb-tegel group relative flex flex-col items-start justify-between overflow-hidden rounded-2xl p-3 text-left"
            style={{ "--tegel": k.kleur } as React.CSSProperties}>
            <span aria-hidden className="flex h-[clamp(2rem,9cqmin,3.5rem)] w-[clamp(2rem,9cqmin,3.5rem)] items-center justify-center rounded-full bg-card text-[clamp(1rem,5cqmin,1.9rem)] transition group-hover:scale-105">{k.emoji}</span>
            <span className="min-w-0">
              <span className="block text-[clamp(0.95rem,6cqmin,2.6rem)] font-semibold leading-tight">{k.naam}</span>
              <span className="flex items-center gap-1 text-[clamp(0.75rem,3cqmin,1.2rem)] opacity-80"><Play className="h-3 w-3" /> {k.sub}</span>
            </span>
          </button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); laad(); }} className="rounded-xl bg-muted p-2">
        <label className="mb-1 block text-xs font-semibold text-muted-foreground">Eigen video of muziek: plak een YouTube-, Spotify- of NPO-link</label>
        <div className="flex gap-2">
          <input value={link} onChange={(e) => { setLink(e.target.value); setFout(false); }} placeholder="https://…" aria-label="Videolink"
            className={cn("sb-selectable min-w-0 flex-1 rounded-lg border bg-background px-2 py-1.5 text-base outline-none focus:ring-2 focus:ring-ring sm:text-sm", fout && "border-destructive")} />
          <button type="submit" className="flex items-center gap-1 rounded-lg bg-primary px-3 text-sm font-bold text-primary-foreground"><Play className="h-4 w-4" /> Toon</button>
        </div>
        {fout && <p className="mt-1 text-xs text-destructive">Deze link herken ik niet. Gebruik een YouTube-, Spotify- of NPO-link.</p>}
      </form>
    </div>
  );
}

/** Iframe met laadindicator tot de video geladen is. */
function VideoFrame({ src }: { src: string }) {
  const [geladen, setGeladen] = useState(false);
  return (
    <div className="relative min-h-0 w-full flex-1">
      <iframe src={src} title="Video" onLoad={() => setGeladen(true)} className="absolute inset-0 h-full w-full border-0" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
      {!geladen && (
        <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-foreground text-background">
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-background/30 border-t-background" />
          <span className="text-sm font-semibold">Video laden…</span>
        </div>
      )}
    </div>
  );
}
