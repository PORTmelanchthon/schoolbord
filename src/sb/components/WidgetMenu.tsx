import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { GripVertical, LayoutGrid, Search, Star, X, type LucideIcon } from "lucide-react";
import { CATEGORIEEN, WIDGET_LIST, type Categorie, type WidgetDef } from "../registry";
import { leesGebruik, menuRaster, vaakGebruikt, zoekWidgets } from "../widgetmenu";
import { Plaatje } from "./menuPlaatjes";
import { useFloatingPosition } from "./useFloatingPosition";
import "./widgetmenu.css";

type Keuze = "alles" | "vaak" | Categorie;
const KNOPPEN: { id: Keuze; naam: string; icoon: LucideIcon; kleur: string }[] = [
  { id: "alles", naam: "Alles", icoon: LayoutGrid, kleur: "var(--primary)" },
  { id: "vaak", naam: "Vaak", icoon: Star, kleur: "#C98A00" },
  ...CATEGORIEEN,
];
const kleurVan = (d: WidgetDef) => CATEGORIEEN.find((c) => c.id === d.categorie)?.kleur ?? "var(--primary)";
const RIJEN = 4, RIJEN_TABLET = 5;

/** Widgetmenu: alle widgets tegelijk in beeld als tekening op wit. Links kies je een soort; het venster houdt dan dezelfde maat. */
export function WidgetMenu({ menuRef, counts, add, onClose }: { menuRef: RefObject<HTMLDivElement | null>; counts: Record<string, number>; add: (type: string) => void; onClose: () => void }) {
  const [keuze, setKeuze] = useState<Keuze>("alles");
  const [zoek, setZoek] = useState("");
  const [gebruik] = useState(leesGebruik);
  // op volgorde van de soorten, zodat dezelfde kleuren bij elkaar staan
  const alle = useMemo(() => CATEGORIEEN.flatMap((c) => WIDGET_LIST.filter((d) => !d.verborgen && d.categorie === c.id)), []);
  const lijst = zoek.trim() ? zoekWidgets(alle, zoek) : keuze === "alles" ? alle : keuze === "vaak" ? vaakGebruikt(alle, gebruik) : alle.filter((d) => d.categorie === keuze);

  const floating = useFloatingPosition();
  // Staat er een widget op volledig scherm, dan wordt het menu na 10 tellen niets doen doorzichtig.
  const [vaag, setVaag] = useState(false);
  const tik = useRef(Date.now());
  useEffect(() => {
    const id = setInterval(() => setVaag(Date.now() - tik.current > 10000 && !!document.querySelector("[data-sb-groot]")), 500);
    return () => clearInterval(id);
  }, []);
  const wakker = () => { tik.current = Date.now(); setVaag(false); };

  const breed = menuRaster(lijst.length, RIJEN, false), tablet = menuRaster(lijst.length, RIJEN_TABLET, false), smal = menuRaster(lijst.length, RIJEN, true);
  const maat = {
    "--kb": breed.kolommen, "--rb": breed.rijen, "--kt": tablet.kolommen, "--rt": tablet.rijen, "--ks": smal.kolommen, "--rs": smal.rijen,
    "--alle-k": menuRaster(alle.length, RIJEN, false).kolommen, "--alle-rs": menuRaster(alle.length, RIJEN, true).rijen,
  };
  return (
    <div ref={(node) => { floating.ref.current = node; menuRef.current = node; }} role="dialog" aria-label="Widgets" data-vaag={vaag || undefined}
      onPointerMove={wakker} onPointerDown={wakker} onKeyDown={wakker} className="sb-wm" style={{ ...maat, ...floating.style } as CSSProperties}>
      <div className="sb-wm-kop">
        <button type="button" className="sb-wm-greep" aria-label="Widgetmenu verplaatsen" title="Slepen om te verplaatsen" {...floating.handle}><GripVertical size={18} /><span>Widgets</span></button>
        <label className="sb-wm-zoek"><Search size={17} aria-hidden="true" />
          <input value={zoek} onChange={(e) => setZoek(e.target.value)} placeholder="Zoeken" aria-label="Zoek widget" className="sb-selectable" enterKeyHint="go"
            onKeyDown={(e) => { const eerste = lijst[0]; if (e.key === "Enter" && zoek.trim() && eerste) add(eerste.type); }} />
          {zoek && <button type="button" aria-label="Zoeken wissen" onClick={() => setZoek("")}><X size={16} /></button>}
        </label>
        <button type="button" className="sb-wm-dicht" aria-label="Widgetmenu sluiten" onClick={onClose}><X size={20} /></button>
      </div>
      <div className="sb-wm-lijf">
        <nav aria-label="Soort widget" className="sb-wm-soorten">
          {KNOPPEN.map((k) => (
            <button key={k.id} type="button" aria-pressed={!zoek.trim() && keuze === k.id} style={{ "--g": k.kleur } as CSSProperties} onClick={() => { setKeuze(k.id); setZoek(""); }}><k.icoon aria-hidden="true" /><span>{k.naam}</span></button>
          ))}
        </nav>
        {lijst.length ? (
          <div className="sb-wm-raster" data-groot={lijst.length <= 8 || undefined}>
            {lijst.map((d) => {
              const n = counts[d.type] ?? 0, naam = d.menuNaam ?? d.naam;
              return (
                <button key={d.type} type="button" onClick={() => add(d.type)} title={`${d.naam} toevoegen${n ? ` (${n}x open)` : ""}`} aria-label={n ? `${d.naam}, ${n}x open` : d.naam} className="sb-wm-tegel">
                  <span className="sb-wm-vak"><Plaatje type={d.type} kleur={kleurVan(d)} icoon={d.icoon} />{n > 0 && <span className="sb-wm-aantal">{n}</span>}</span>
                  <span className="sb-wm-naam" data-lang={naam.length > 13 || undefined}>{naam}</span>
                </button>
              );
            })}
          </div>
        ) : <p className="sb-wm-leeg">Geen widget gevonden voor “{zoek.trim()}”.</p>}
      </div>
    </div>
  );
}
