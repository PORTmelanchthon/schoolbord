import { useState } from "react";
import { ExternalLink, Play, X } from "lucide-react";
import type { WidgetProps } from "../registry";
import { cn } from "@/lib/utils";

export const KANALEN = [
  { id: "jj", naam: "Jeugdjournaal", sub: "Uitzending van vandaag", emoji: "📺", kleur: "#E5484D", url: "https://nos.nl/jeugdjournaal" },
  { id: "op3", naam: "NOS op 3", sub: "Nieuws uitgelegd", emoji: "🔍", kleur: "#F08A24", url: "https://nos.nl/op3" },
  { id: "nos", naam: "NOS Nieuws", sub: "Laatste nieuws", emoji: "📰", kleur: "#00447C", url: "https://nos.nl" },
  { id: "schooltv", naam: "Schooltv", sub: "Korte lesvideo's", emoji: "🎓", kleur: "#22A06B", url: "https://schooltv.nl" },
] as const;

/** Zet een YouTube- of NPO-link om naar een insluit-adres; null als het niet herkend wordt. */
export function nieuwsEmbed(raw: string): string | null {
  const s = raw.trim();
  const yt = s.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&modestbranding=1`;
  const npo = s.match(/npo(?:start)?\.nl\/.*?([A-Z]{2,5}_\d{6,})/);
  if (npo) return `https://start-player.npo.nl/embed/${npo[1]}`;
  return null;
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
    return (
      <div className="relative h-full w-full bg-foreground">
        <iframe src={embed} title="Nieuwsvideo" className="h-full w-full" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
        <button onClick={() => update({ embed: null })} aria-label="Sluit video" className="absolute right-2 top-2 rounded-full bg-background/90 p-1.5 shadow hover:bg-background"><X className="h-4 w-4" /></button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3 overflow-auto p-3">
      <div className="grid flex-1 grid-cols-2 gap-2">
        {KANALEN.map((k) => (
          <a key={k.id} href={k.url} target="_blank" rel="noopener noreferrer"
            className="sb-key group relative flex flex-col justify-end overflow-hidden rounded-2xl p-3 text-primary-foreground"
            style={{ background: `linear-gradient(145deg, ${k.kleur}, ${k.kleur}cc)` }}>
            <span className="absolute -right-2 -top-3 text-[clamp(2.5rem,14cqw,5rem)] opacity-90 transition group-hover:scale-110">{k.emoji}</span>
            <span className="text-[clamp(0.95rem,4.5cqw,1.4rem)] font-black leading-tight">{k.naam}</span>
            <span className="flex items-center gap-1 text-xs opacity-90">{k.sub} <ExternalLink className="h-3 w-3" /></span>
          </a>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); laad(); }} className="rounded-xl bg-muted p-2">
        <label className="mb-1 block text-xs font-semibold text-muted-foreground">Video op het bord: plak een YouTube- of NPO-link</label>
        <div className="flex gap-2">
          <input value={link} onChange={(e) => { setLink(e.target.value); setFout(false); }} placeholder="https://…" aria-label="Videolink"
            className={cn("sb-selectable min-w-0 flex-1 rounded-lg border bg-background px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring", fout && "border-destructive")} />
          <button type="submit" className="flex items-center gap-1 rounded-lg bg-primary px-3 text-sm font-bold text-primary-foreground"><Play className="h-4 w-4" /> Toon</button>
        </div>
        {fout && <p className="mt-1 text-xs text-destructive">Deze link herken ik niet. Gebruik een YouTube- of NPO-link.</p>}
      </form>
    </div>
  );
}
