import { useId, type CSSProperties } from "react";
import { InstelGroep, Keuze } from "../instellen";
import type { WidgetProps } from "../registry";
import { cn } from "@/lib/utils";

type Stand = { id: string; sleutel: string; label: string; oud?: string; sub: string; lamp: string; /** Donkere tint voor het woord, goed leesbaar op wit. */ tekst: string };
const STANDEN: Stand[] = [
  { id: "stil", sleutel: "rood", label: "Stilte", oud: "Stilwerken", sub: "Iedereen werkt in stilte", lamp: "#F23B34", tekst: "#B3261E" },
  { id: "fluister", sleutel: "oranje", label: "Fluisteren", sub: "Zacht met je buur", lamp: "#FFA41B", tekst: "#A34A00" },
  { id: "overleg", sleutel: "groen", label: "Overleggen", oud: "Vrij overleg", sub: "Samen in je groepje", lamp: "#25C46B", tekst: "#11703F" },
];
/** Vierde stand zonder lamp: een gewone knop onder de tekst. */
const KLASSIKAAL: Stand = { id: "klassikaal", sleutel: "blauw", label: "Klassikaal", sub: "Eén spreekt, de rest luistert", lamp: "#7B8794", tekst: "var(--primary)" };

/** Eigen tekst van de docent, of null zolang de standaardtekst er staat (ook die van eerdere versies). */
function eigenTekst(labels: Record<string, unknown> | undefined, s: Stand): string | null {
  const t = labels?.[s.sleutel];
  return typeof t === "string" && t.trim() && t !== s.label && t !== s.oud ? t.trim() : null;
}

/** Eén lamp: glas in een ring, met een kap erboven die schaduw op het glas geeft. */
function Lamp({ kleur, aan }: { kleur: string; aan: boolean }) {
  const id = useId().replace(/:/g, "");
  const mix = (deel: number, met: string) => ({ stopColor: `color-mix(in oklab, ${kleur} ${deel}%, ${met})` });
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <defs>
        <radialGradient id={`${id}g`} cx=".5" cy=".5" r=".56">
          <stop offset="0" style={aan ? mix(58, "white") : mix(30, "#1a1e25")} />
          <stop offset=".55" style={aan ? mix(100, "white") : mix(21, "#14181e")} />
          <stop offset="1" style={aan ? mix(86, "black") : mix(12, "#0d1015")} />
        </radialGradient>
        <linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a525f" /><stop offset="1" stopColor="#1b2027" /></linearGradient>
        <clipPath id={`${id}c`}><circle cx="50" cy="52" r="40" /></clipPath>
      </defs>
      <circle cx="50" cy="52" r="44" fill="#0b0e12" />
      <circle cx="50" cy="52" r="40" fill={`url(#${id}g)`} />
      <g clipPath={`url(#${id}c)`}>
        <path d="M6 52 A44 44 0 0 1 94 52 A46 35 0 0 0 6 52Z" fill="#000" opacity={aan ? 0.14 : 0.35} />
      </g>
      <path d="M3 57 A47.3 47.3 0 1 1 97 57 A48 45 0 0 0 3 57Z" fill={`url(#${id}k)`} />
    </svg>
  );
}

/** Stoplicht voor de werkvorm: rustig wit vlak, de lampen zijn zelf de knoppen. */
export function Stoplicht({ data, update }: WidgetProps) {
  const weergave: "beide" | "licht" | "kaart" = data.weergave === "licht" || data.weergave === "kaart" ? data.weergave : "beide";
  const klassikaal = data.stand === "klassikaal" && weergave !== "licht";
  const actief = klassikaal ? KLASSIKAAL : STANDEN.find((s) => s.id === data.stand) ?? STANDEN.find((s) => s.sleutel === data.active) ?? STANDEN[0]!;
  const eigen = eigenTekst(data.labels, actief);
  const label = eigen ?? actief.label;
  // Letters zo groot dat het langste woord past en de tekst op hooguit twee à drie regels komt.
  const langste = Math.max(6, Math.ceil(label.length / 2), ...label.split(/\s+/).map((w) => w.length));
  const naam = (s: Stand) => eigenTekst(data.labels, s) ?? s.label;
  return (
    <div className={cn("sl", `sl-${weergave}`)} style={{ "--len": langste } as CSSProperties}>
      <div className="sl-kast" role="group" aria-label="Stoplicht">
        {STANDEN.map((s) => (
          <button key={s.id} type="button" className="sl-lamp" aria-pressed={s === actief} aria-label={naam(s)} title={naam(s)}
            style={{ "--lamp": s.lamp } as CSSProperties} onClick={() => update({ stand: s.id, active: s.sleutel })}>
            <Lamp kleur={s.lamp} aan={s === actief} />
          </button>
        ))}
      </div>
      {weergave !== "licht" && (
        <div className="sl-tekst">
          <div aria-live="polite">
            <p className="sl-label" style={{ color: actief.tekst }}>{label}</p>
            {!eigen && <p className="sl-sub">{actief.sub}</p>}
          </div>
          <button type="button" className="sl-klas" aria-pressed={klassikaal} onClick={() => update({ stand: "klassikaal", active: "rood" })}>{naam(KLASSIKAAL)}</button>
        </div>
      )}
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
        <Keuze value={(data.weergave as string) ?? "beide"} opties={[["beide", "Licht en tekst"], ["licht", "Alleen licht"], ["kaart", "Tekst groot"]]} onChange={(weergave) => update({ weergave })} />
      </InstelGroep>
      <InstelGroep titel="Eigen tekst">
        {[...STANDEN, KLASSIKAAL].map((s) => (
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
