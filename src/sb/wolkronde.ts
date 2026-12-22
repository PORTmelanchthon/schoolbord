import { useBoard } from "./store";
import { manageWordcloudRound } from "./wordcloud.functions";

/** De lopende woordwolkronde per widget. Staat in sessionStorage: overleeft verversen en van klas wisselen,
 *  maar niet het sluiten van het tabblad. Bewust niet in het bord zelf, want de sleutel geeft toegang tot
 *  de namen van leerlingen en zou anders meegaan in een gedeeld bord of een back-up. */
export interface Ronde { code: string; hostToken: string }
const VOOR = "schoolbord:woordwolk:";
/** Iets langer dan "Ongedaan maken" na het sluiten van een widget. */
const WACHT = 10_000;

export function leesRonde(id: string): Ronde | null {
  try {
    const r = JSON.parse(sessionStorage.getItem(VOOR + id) ?? "null");
    return r && typeof r.code === "string" && typeof r.hostToken === "string" ? { code: r.code, hostToken: r.hostToken } : null;
  } catch { return null; }
}
export function bewaarRonde(id: string, ronde: Ronde | null) {
  try { if (ronde) sessionStorage.setItem(VOOR + id, JSON.stringify(ronde)); else sessionStorage.removeItem(VOOR + id); } catch { /* geen opslag: ronde werkt, maar overleeft verversen niet */ }
}

const weesRondes = () => {
  const op = new Set(useBoard.getState().tabs.flatMap((t) => t.widgets.map((w) => w.id)));
  try { return Object.keys(sessionStorage).filter((k) => k.startsWith(VOOR)).map((k) => k.slice(VOOR.length)).filter((id) => !op.has(id)); } catch { return []; }
};

/** Wist de ronde op de server als het widget (of de klas) echt gesloten is en niet is teruggezet. */
export function ruimRondesOp(): () => void {
  let klok: ReturnType<typeof setTimeout> | undefined;
  const ruim = () => {
    klok = undefined;
    for (const id of weesRondes()) {
      const ronde = leesRonde(id);
      bewaarRonde(id, null);
      if (ronde) void manageWordcloudRound({ data: { ...ronde, action: "clear" } }).catch(() => {});
    }
  };
  const plan = () => { if (weesRondes().length) { clearTimeout(klok); klok = setTimeout(ruim, WACHT); } };
  plan();
  const stop = useBoard.subscribe((s, vorig) => { if (s.tabs !== vorig.tabs && klok === undefined) plan(); });
  return () => { clearTimeout(klok); stop(); };
}
