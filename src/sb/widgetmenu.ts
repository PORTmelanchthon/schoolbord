/** Zoeken, "Vaak gebruikt" en de verdeling van het widgetmenu; zonder React zodat het los te testen is. */
export interface MenuWidget { type: string; naam: string; menuNaam?: string; omschrijving?: string | undefined; zoek?: string }

const KEY = "schoolbord:gebruik";
export const VAAK_MAX = 8;
/** Zolang een docent nog weinig heeft geopend, vullen deze de lijst aan. */
export const VAAK_START = ["timer", "namen", "stoplicht", "notities", "vandaag", "nieuws", "klok", "geluidsmeter"];

/** Hoe vaak elk widget op dit apparaat is toegevoegd (blijft lokaal). */
export function leesGebruik(): Record<string, number> {
  try {
    const g: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (!g || typeof g !== "object") return {};
    return Object.fromEntries(Object.entries(g).filter((e): e is [string, number] => typeof e[1] === "number" && e[1] > 0));
  } catch { return {}; }
}
export function telGebruik(type: string) {
  const g = leesGebruik();
  try { localStorage.setItem(KEY, JSON.stringify({ ...g, [type]: (g[type] ?? 0) + 1 })); } catch { /* vol of geblokkeerd: dan niet onthouden */ }
}

export function vaakGebruikt<T extends MenuWidget>(lijst: T[], gebruik: Record<string, number>): T[] {
  const eigen = lijst.filter((d) => gebruik[d.type]).sort((a, b) => (gebruik[b.type] ?? 0) - (gebruik[a.type] ?? 0));
  const rest = VAAK_START.flatMap((t) => lijst.filter((d) => d.type === t && !gebruik[t]));
  return [...eigen, ...rest].slice(0, VAAK_MAX);
}

const plat = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function zoekWidgets<T extends MenuWidget>(lijst: T[], vraag: string): T[] {
  const woorden = plat(vraag).split(/\s+/).filter(Boolean);
  const raak = lijst.filter((d) => { const t = plat(`${d.naam} ${d.omschrijving ?? ""} ${d.zoek ?? ""}`); return woorden.every((w) => t.includes(w)); });
  // een naam die met de vraag begint staat vooraan
  const begint = (d: T) => (plat(d.naam).startsWith(woorden[0] ?? "") ? 0 : 1);
  return raak.sort((a, b) => begint(a) - begint(b));
}

/** Kolommen en rijen: een korte lijst krijgt grotere plaatjes, het venster zelf blijft even groot. */
export function menuRaster(n: number, maxRijen: number, smal: boolean): { kolommen: number; rijen: number } {
  const kolommen = smal ? (n <= 8 ? 2 : n <= 15 ? 3 : 4) : n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : Math.max(5, Math.ceil(n / maxRijen));
  return { kolommen, rijen: Math.max(2, Math.ceil(n / kolommen)) };
}
