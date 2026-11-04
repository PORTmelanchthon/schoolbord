/** Browser-veilige kaartlogica: gebieden, Nederlandse namen en quizkeuze. */
export type KaartType = "staatkundig" | "natuurkundig" | "stom";
export type Gebied = "wereld" | "europa" | "azie" | "afrika" | "noord-amerika" | "zuid-amerika" | "oceanie" | "nederland";

export const GEBIEDEN: { id: Gebied; naam: string; box: [[number, number], [number, number]] }[] = [
  { id: "wereld", naam: "Wereld", box: [[-170, -58], [180, 83]] },
  { id: "europa", naam: "Europa", box: [[-25, 34], [45, 71]] },
  { id: "azie", naam: "Azië", box: [[26, -11], [150, 56]] },
  { id: "afrika", naam: "Afrika", box: [[-18, -35], [52, 38]] },
  { id: "noord-amerika", naam: "Noord-Amerika", box: [[-168, 7], [-52, 72]] },
  { id: "zuid-amerika", naam: "Zuid-Amerika", box: [[-82, -56], [-34, 13]] },
  { id: "oceanie", naam: "Oceanië", box: [[110, -48], [180, 0]] },
  { id: "nederland", naam: "Nederland", box: [[3.3, 50.7], [7.3, 53.6]] },
];

export const KAARTTYPEN: { id: KaartType; naam: string }[] = [
  { id: "staatkundig", naam: "Staatkundig" },
  { id: "natuurkundig", naam: "Natuurkundig" },
  { id: "stom", naam: "Stomme kaart" },
];

/** Hoofdsteden (Nederlandse schrijfwijze) op ISO alpha-2. */
export const HOOFDSTAD: Record<string, string> = {
  NL: "Amsterdam", BE: "Brussel", DE: "Berlijn", FR: "Parijs", GB: "Londen", IE: "Dublin", ES: "Madrid", PT: "Lissabon", IT: "Rome",
  CH: "Bern", AT: "Wenen", LU: "Luxemburg", DK: "Kopenhagen", NO: "Oslo", SE: "Stockholm", FI: "Helsinki", IS: "Reykjavik", PL: "Warschau",
  CZ: "Praag", SK: "Bratislava", HU: "Boedapest", SI: "Ljubljana", HR: "Zagreb", BA: "Sarajevo", RS: "Belgrado", ME: "Podgorica",
  AL: "Tirana", MK: "Skopje", GR: "Athene", BG: "Sofia", RO: "Boekarest", MD: "Chisinau", UA: "Kyiv", BY: "Minsk", LT: "Vilnius",
  LV: "Riga", EE: "Tallinn", RU: "Moskou", TR: "Ankara", CY: "Nicosia", XK: "Pristina",
  US: "Washington D.C.", CA: "Ottawa", MX: "Mexico-Stad", CU: "Havana", GT: "Guatemala-Stad", BR: "Brasília", AR: "Buenos Aires",
  CL: "Santiago", PE: "Lima", CO: "Bogota", VE: "Caracas", EC: "Quito", BO: "Sucre", PY: "Asunción", UY: "Montevideo", SR: "Paramaribo", GY: "Georgetown",
  CN: "Peking", JP: "Tokio", KR: "Seoul", KP: "Pyongyang", IN: "New Delhi", PK: "Islamabad", BD: "Dhaka", ID: "Jakarta", TH: "Bangkok",
  VN: "Hanoi", PH: "Manilla", MY: "Kuala Lumpur", MN: "Ulaanbaatar", KZ: "Astana", IR: "Teheran", IQ: "Bagdad", SA: "Riyad", SY: "Damascus",
  IL: "Jeruzalem", JO: "Amman", AF: "Kabul", NP: "Kathmandu", MM: "Naypyidaw", LK: "Colombo",
  EG: "Caïro", MA: "Rabat", DZ: "Algiers", TN: "Tunis", LY: "Tripoli", NG: "Abuja", GH: "Accra", KE: "Nairobi", ET: "Addis Abeba",
  ZA: "Pretoria", CD: "Kinshasa", TZ: "Dodoma", UG: "Kampala", SN: "Dakar", ML: "Bamako", SD: "Khartoem", AO: "Luanda", MG: "Antananarivo",
  ZW: "Harare", MZ: "Maputo", SO: "Mogadishu", CM: "Yaoundé", NE: "Niamey", TD: "N'Djamena", ZM: "Lusaka", NA: "Windhoek", BW: "Gaborone",
  AU: "Canberra", NZ: "Wellington", PG: "Port Moresby", FJ: "Suva",
};

export const PROV_HOOFDSTAD: Record<string, string> = {
  Groningen: "Groningen", Fryslân: "Leeuwarden", Drenthe: "Assen", Overijssel: "Zwolle", Flevoland: "Lelystad", Gelderland: "Arnhem",
  Utrecht: "Utrecht", "Noord-Holland": "Haarlem", "Zuid-Holland": "Den Haag", Zeeland: "Middelburg", "Noord-Brabant": "'s-Hertogenbosch", Limburg: "Maastricht",
};

let regio: Intl.DisplayNames | null = null;
/** Nederlandse landnaam op basis van ISO alpha-2, met Engelse naam als terugval. */
export function landNaam(alpha2: string | undefined, fallback: string) {
  if (!alpha2) return fallback;
  try {
    regio ??= new Intl.DisplayNames(["nl"], { type: "region" });
    return regio.of(alpha2) ?? fallback;
  } catch {
    return fallback;
  }
}

export function inBox([lon, lat]: [number, number], box: [[number, number], [number, number]]) {
  return lon >= box[0][0] && lon <= box[1][0] && lat >= box[0][1] && lat <= box[1][1];
}

/** Volgende quizvraag: nooit twee keer achter elkaar dezelfde. */
export function volgendeVraag(ids: string[], vorige: string | null, rnd = Math.random): string | null {
  const pool = ids.filter((i) => i !== vorige);
  if (!pool.length) return ids[0] ?? null;
  return pool[Math.floor(rnd() * pool.length)]!;
}
