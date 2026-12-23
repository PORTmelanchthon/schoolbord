import { useState, type CSSProperties, type RefObject } from "react";
import { ChevronLeft, Clock3, Users, Presentation, GraduationCap, Dices, Star, Search, X } from "lucide-react";
import { WIDGET_LIST } from "../registry";
import { Plaatje } from "./menuPlaatjes";
import "./menuProto.css";

const GROEPEN = [
  { id: "tijd", naam: "Tijd", icoon: Clock3, kleur: "#2F6FC4", k: 2, breed: 14, w: ["vandaag", "planning", "timer", "klok"] },
  { id: "klas", naam: "Klas", icoon: Users, kleur: "#D9701A", k: 4, breed: 28, w: ["namen", "stoplicht", "geluidsmeter", "geluiden", "schoolregels", "woordwolk", "verjaardag"] },
  { id: "games", naam: "Games", icoon: Dices, kleur: "#D6337C", k: 2, breed: 14, w: ["dobbelstenen", "score", "galgje", "raadspel"] },
  { id: "bord", naam: "Bord", icoon: Presentation, kleur: "#7A4FC0", k: 4, breed: 32, w: ["notities", "krijtbord", "afdekken", "screenshot", "nieuws", "qr", "calculator", "stl"] },
  { id: "vak", naam: "Vakken", icoon: GraduationCap, kleur: "#0F8A7E", k: 3, breed: 24, w: ["aardrijkskunde", "natuurkunde", "scheikunde", "lichaam", "muziek"] },
];
const VAAK = ["timer", "namen", "stoplicht", "notities", "vandaag", "nieuws", "klok", "geluidsmeter"];
const def = (t: string) => WIDGET_LIST.find((d) => d.type === t)!;
const kleurVan = (t: string) => GROEPEN.find((g) => g.w.includes(t))!.kleur;
const g = (kleur: string, extra: object = {}) => ({ "--g": kleur, ...extra }) as CSSProperties;

export const protoMenu = () => (typeof location === "undefined" ? null : new URLSearchParams(location.search).get("menu"));

export function MenuProto({ soort, add, counts, menuRef, onClose }: { soort: string; add: (t: string) => void; counts: Record<string, number>; menuRef: RefObject<HTMLDivElement | null>; onClose: () => void }) {
  const [groep, setGroep] = useState<string | null>(null);
  const Kop = ({ titel = "Widgets", terug = false }) => (
    <div className="sbm-kop">
      {terug ? <button className="sbm-terug" onClick={() => setGroep(null)}><ChevronLeft />{titel}</button> : <h2>{titel}</h2>}
      <div className="sbm-zoek"><Search size={17} />Zoeken</div>
      <button className="sbm-x" aria-label="Sluiten" onClick={onClose}><X size={20} /></button>
    </div>);
  const aantal = (t: string) => !!counts[t] && <span className="sbm-n">{counts[t]}</span>;
  const Tegel = ({ t }: { t: string }) => { const d = def(t); return (
    <button className="sbm-t" style={g(kleurVan(t))} onClick={() => add(t)}><span className="sbm-ic"><d.icoon />{aantal(t)}</span><span className="sbm-naam">{d.naam.replace(" & stopwatch", "")}</span></button>); };
  const open = GROEPEN.find((x) => x.id === groep);

  // Ronde 2: D = tegels, E = losse plaatjes, F = plaatje met naam ernaast. ?extra=12 vult aan om groei te testen.
  if ("DEF".includes(soort)) {
    const extra = Number(new URLSearchParams(location.search).get("extra") ?? 0);
    const alle = GROEPEN.flatMap((x) => x.w), lijst = [...alle, ...alle.slice(0, extra)];
    const n = lijst.length, smalN = soort === "F" ? 2 : 4, breedN = soort === "F" ? (n > 30 ? 5 : 4) : Math.ceil(n / 4);
    return (
      <div ref={menuRef} className={`sbm sbm-${soort} sbm-plat`} style={{ "--smal": smalN, "--sr": Math.ceil(n / smalN), "--breed": breedN, "--mid": soort === "F" ? 4 : 7 } as CSSProperties}><Kop />
        <div className="r">{lijst.map((t, i) => <button key={i} className="sbm-p" style={g(kleurVan(t))} onClick={() => add(t)}><span className="v"><Plaatje type={t} kleur={kleurVan(t)} />{i < alle.length && aantal(t)}</span><span className={def(t).naam.length > 13 && soort !== "F" ? "sbm-naam lang" : "sbm-naam"}>{def(t).naam.replace(" & stopwatch", "")}</span></button>)}</div>
      </div>);
  }
  if (soort === "A") return (
    <div ref={menuRef} className="sbm sbm-A"><Kop />
      <div className="vakken">{GROEPEN.map((x) => <section key={x.id} style={g(x.kleur, { gridColumn: `span ${x.breed}`, "--k": x.k })}><h3>{x.naam}</h3><div className="r">{x.w.map((t) => <Tegel key={t} t={t} />)}</div></section>)}</div>
    </div>);
  if (soort === "B") return (
    <div ref={menuRef} className="sbm sbm-B"><Kop />
      <div className="lijf">
        <nav role="tablist">{[{ id: null, naam: "Vaak", icoon: Star, kleur: "#22314a" }, ...GROEPEN].map((x) => <button key={x.naam} role="tab" aria-selected={groep === x.id} style={g(x.kleur)} onClick={() => setGroep(x.id)}><x.icoon />{x.naam}</button>)}</nav>
        <div className={(open?.w ?? VAAK).length <= 4 ? "r vier" : "r"}>{(open?.w ?? VAAK).map((t) => <button key={t} className="sbm-k" style={g(kleurVan(t))} onClick={() => add(t)}><span className="v"><Plaatje type={t} kleur={kleurVan(t)} />{aantal(t)}</span><span className="sbm-naam">{def(t).naam.replace(" & stopwatch", "")}</span></button>)}</div>
      </div>
    </div>);
  return (
    <div ref={menuRef} className="sbm sbm-C"><Kop titel={open?.naam ?? "Widgets"} terug={!!open} />
      <div className="bin">{open ? <div className="r open">{open.w.map((t) => <Tegel key={t} t={t} />)}</div> : <>
        <div className="r">{VAAK.slice(0, 6).map((t) => <Tegel key={t} t={t} />)}</div>
        <div className="mappen">{GROEPEN.map((x) => <button key={x.id} className="map" style={g(x.kleur)} onClick={() => setGroep(x.id)}><span className="doos">{x.w.slice(0, 4).map((t) => { const I = def(t).icoon; return <I key={t} />; })}</span><span className="sbm-naam">{x.naam}</span></button>)}</div></>}
      </div>
    </div>);
}
