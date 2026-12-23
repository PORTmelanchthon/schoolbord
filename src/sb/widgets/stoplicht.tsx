import type { CSSProperties } from "react";
import { MessagesSquare, Presentation, Volume1, VolumeX, type LucideIcon } from "lucide-react";
import { InstelGroep, Keuze } from "../instellen";
import type { WidgetProps } from "../registry";
import { cn } from "@/lib/utils";

type StandId = "stil" | "fluister" | "overleg" | "klassikaal";
type Sleutel = "rood" | "oranje" | "groen" | "blauw";
/** `vlak` is donker genoeg voor witte tekst (minstens 4,5:1), `lamp` is de kleur van het glas. */
const STANDEN: { id: StandId; sleutel: Sleutel; label: string; oud?: string; sub: string; icoon: LucideIcon; vlak: string; lamp: string }[] = [
  { id: "stil", sleutel: "rood", label: "Stilte", oud: "Stilwerken", sub: "Iedereen werkt in stilte", icoon: VolumeX, vlak: "#C02A33", lamp: "#FF4238" },
  { id: "fluister", sleutel: "oranje", label: "Fluisteren", sub: "Zacht met je buur", icoon: Volume1, vlak: "#B4530A", lamp: "#FFAA1F" },
  { id: "overleg", sleutel: "groen", label: "Overleggen", oud: "Vrij overleg", sub: "Samen in je groepje", icoon: MessagesSquare, vlak: "#13794A", lamp: "#2FDB7C" },
  { id: "klassikaal", sleutel: "blauw", label: "Klassikaal", sub: "Eén spreekt, de rest luistert", icoon: Presentation, vlak: "#0B4F8A", lamp: "#1C7ED6" },
];

/** Eigen tekst van de docent, of null zolang de standaardtekst er staat (ook die van eerdere versies). */
function eigenTekst(labels: Record<string, unknown> | undefined, s: (typeof STANDEN)[number]): string | null {
  const t = labels?.[s.sleutel];
  return typeof t === "string" && t.trim() && t !== s.label && t !== s.oud ? t.trim() : null;
}

/**
 * Stoplicht voor de werkvorm: het vlak kleurt mee, zodat het achter in de klas te zien is.
 * De lampen zijn zelf de knoppen; "Klassikaal" is het ronde blauwe bord dat eraan hangt.
 */
export function Stoplicht({ data, update }: WidgetProps) {
  const actief = STANDEN.find((s) => s.id === data.stand) ?? STANDEN.find((s) => s.sleutel === data.active) ?? STANDEN[0]!;
  const weergave: "beide" | "licht" | "kaart" = data.weergave === "licht" || data.weergave === "kaart" ? data.weergave : "beide";
  const eigen = eigenTekst(data.labels, actief);
  const label = eigen ?? actief.label;
  // Letters zo groot dat het langste woord past en de tekst op hooguit twee à drie regels komt.
  const langste = Math.max(4, Math.ceil(label.length / 2), ...label.split(/\s+/).map((w) => w.length));
  const kies = (s: (typeof STANDEN)[number]) => update({ stand: s.id, active: s.sleutel === "blauw" ? "rood" : s.sleutel });
  const bordTekst = eigenTekst(data.labels, STANDEN[3]!) ?? "";
  const knop = (s: (typeof STANDEN)[number]) => (
    <button key={s.id} type="button" aria-pressed={s === actief} aria-label={eigenTekst(data.labels, s) ?? s.label} title={eigenTekst(data.labels, s) ?? s.label}
      onClick={() => kies(s)} className={s.sleutel === "blauw" ? "sl-bord" : "sl-lamp"} style={{ "--lamp": s.lamp } as CSSProperties}>
      <s.icoon aria-hidden strokeWidth={2.2} />
      {s.sleutel === "blauw" && <span aria-hidden className="sl-onder">{bordTekst && bordTekst.length <= 11 ? bordTekst : s.label}</span>}
    </button>
  );
  return (
    <div className={cn("sl", `sl-${weergave}`)} style={{ "--vlak": actief.vlak, "--gloed": actief.lamp, "--len": langste } as CSSProperties}>
      <div className="sl-vlak">
        <div className="sl-paal" role="group" aria-label="Stoplicht">
          <div className="sl-kast">{STANDEN.slice(0, 3).map(knop)}</div>
          {knop(STANDEN[3]!)}
        </div>
        <div key={actief.id} className="sl-tekst" aria-live="polite">
          <actief.icoon aria-hidden className="sl-icoon" strokeWidth={1.7} />
          <p className="sl-label">{label}</p>
          {!eigen && <p className="sl-sub">{actief.sub}</p>}
        </div>
      </div>
    </div>
  );
}

/** Oude losse widget "Werkhouding": hetzelfde ontwerp, met de tekst groot. */
export function Werkhouding(props: WidgetProps) {
  return <Stoplicht {...props} data={{ weergave: "kaart", ...props.data }} />;
}

export function StoplichtSettings({ data, update }: WidgetProps) {
  return (
    <>
      <InstelGroep titel="Weergave">
        <Keuze value={(data.weergave as string) ?? "beide"} opties={[["beide", "Licht en tekst"], ["licht", "Licht groot"], ["kaart", "Tekst groot"]]} onChange={(weergave) => update({ weergave })} />
      </InstelGroep>
      <InstelGroep titel="Eigen tekst">
        {STANDEN.map((s) => (
          <label key={s.id} className="flex items-center gap-2 text-sm">
            <span className="h-5 w-5 shrink-0 rounded-full" style={{ background: s.lamp }} />
            <input className="sb-selectable h-11 w-full rounded-lg border bg-background px-3" aria-label={`Tekst bij ${s.sleutel}`} placeholder={s.label} maxLength={40}
              value={eigenTekst(data.labels, s) === null ? "" : (data.labels[s.sleutel] as string)}
              onChange={(e) => update({ labels: { ...data.labels, [s.sleutel]: e.target.value } })} />
          </label>
        ))}
      </InstelGroep>
    </>
  );
}
