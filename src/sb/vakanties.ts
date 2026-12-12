/**
 * Schoolvakanties regio Midden (heel Zuid-Holland, dus ook Rotterdam en Lansingerland).
 * Bron: rijksoverheid.nl, overzicht schoolvakanties 2026-2027 en 2027-2028 (gecontroleerd 12 dec 2026).
 * Herfst- en voorjaarsvakantie zijn adviesdata; de school kan afwijken (zie schoolgids).
 */
export interface Vakantie { naam: string; van: string; tot: string }
export const VAKANTIES_MIDDEN: Vakantie[] = [
  { naam: "Kerstvakantie", van: "2026-12-19", tot: "2027-01-03" },
  { naam: "Voorjaarsvakantie", van: "2027-02-20", tot: "2027-02-28" },
  { naam: "Meivakantie", van: "2027-04-24", tot: "2027-05-02" },
  { naam: "Zomervakantie", van: "2027-07-17", tot: "2027-08-29" },
  { naam: "Herfstvakantie", van: "2027-10-16", tot: "2027-10-24" },
  { naam: "Kerstvakantie", van: "2027-12-25", tot: "2028-01-09" },
  { naam: "Voorjaarsvakantie", van: "2028-02-26", tot: "2028-03-05" },
  { naam: "Meivakantie", van: "2028-04-29", tot: "2028-05-07" },
  { naam: "Zomervakantie", van: "2028-07-08", tot: "2028-08-20" },
];
export const VAKANTIE_BRON = "https://www.rijksoverheid.nl/onderwerpen/schoolvakanties/overzicht-schoolvakanties-per-schooljaar";

/** Lokale middernacht van een ISO-datum (geen tijdzone-verschuiving). */
export function dag(iso: string): Date { const [y, m, d] = iso.split("-").map(Number); return new Date(y!, (m ?? 1) - 1, d ?? 1); }

/** Volgende (of huidige) vakantie vanaf `nu`. */
export function volgendeVakantie(nu: Date, lijst = VAKANTIES_MIDDEN): (Vakantie & { bezig: boolean }) | null {
  const vandaag = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate());
  for (const v of lijst) {
    if (dag(v.tot) >= vandaag) return { ...v, bezig: dag(v.van) <= vandaag };
  }
  return null;
}

/** Hele kalenderdagen tot `doel` (0 = vandaag). */
export function dagenTot(nu: Date, doel: Date): number {
  const a = Date.UTC(nu.getFullYear(), nu.getMonth(), nu.getDate());
  const b = Date.UTC(doel.getFullYear(), doel.getMonth(), doel.getDate());
  return Math.round((b - a) / 86400000);
}

/** Schooldagen (ma t/m vr, buiten vakanties) vóór `doel`, vanaf vandaag meegerekend. */
export function schooldagenTot(nu: Date, doel: Date, lijst = VAKANTIES_MIDDEN): number {
  let n = 0;
  const d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate());
  const eind = new Date(doel.getFullYear(), doel.getMonth(), doel.getDate());
  for (let i = 0; d < eind && i < 800; i++) {
    const wd = d.getDay();
    const inVak = lijst.some((v) => d >= dag(v.van) && d <= dag(v.tot));
    if (wd !== 0 && wd !== 6 && !inVak) n++;
    d.setDate(d.getDate() + 1);
  }
  return n;
}
