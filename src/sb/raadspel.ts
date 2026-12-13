// Rekenwerk voor "Waar leggie dan?" (plek raden op een wereldkaart). Browser-veilig, zonder React.

export type LatLon = [number, number]; // [breedte, lengte]

export interface RaadFoto {
  id: string;
  src: string; // pad onder public/raadspel/
  lat: number;
  lon: number;
  plek: string;
  land: string;
  auteur: string;
  licentie: string;
  licentieUrl: string;
  pagina: string;
}

export const AARDSTRAAL_KM = 6371;
export const MAX_PUNTEN = 1000;

/** Afstand over het aardoppervlak (haversine), in km. */
export function afstandKm(a: LatLon, b: LatLon): number {
  const r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r,
    dLon = (b[1] - a[1]) * r;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * AARDSTRAAL_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Punten per ronde: binnen 25 km de volle 1000, daarna zakt het geleidelijk (500 km ≈ 790, 2000 km ≈ 370). */
export function punten(km: number): number {
  if (!Number.isFinite(km) || km < 0) return 0;
  if (km <= 25) return MAX_PUNTEN;
  return Math.round(MAX_PUNTEN * Math.exp(-(km - 25) / 2000));
}

/** Afstand leesbaar voor het bord: "850 m", "12 km", "1.240 km". */
export function afstandTekst(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1).replace(".", ",")} km`;
  return `${Math.round(km).toLocaleString("nl-NL")} km`;
}

/** Willekeurige volgorde van n foto's (Fisher-Yates), zonder dezelfde foto twee keer. */
export function trekRondes(ids: string[], n: number, rnd: () => number = Math.random): string[] {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a.slice(0, Math.max(1, Math.min(n, a.length)));
}

/** Kort oordeel bij een afstand, zonder punten te verbergen. */
export function oordeel(km: number): string {
  if (km <= 25) return "Raak!";
  if (km <= 300) return "Heel dichtbij";
  if (km <= 1000) return "Dichtbij";
  if (km <= 3000) return "Goede richting";
  return "Ver weg";
}

// ---------- Mapillary (360°-straatbeelden, live geladen; er wordt niets opgeslagen) ----------
// De client token geeft alleen leesrechten en mag daarom in de site staan.
export const MAPILLARY_TOKEN: string = import.meta.env["VITE_MAPILLARY_TOKEN"] ?? "";
export const MAPILLARY_API = "https://graph.mapillary.com/images";

export interface RaadPlek {
  id: string;
  lat: number;
  lon: number;
  beeld: string; // equirectangulaire 360°-foto (of gewone foto als pano false)
  pano: boolean;
  maker: string;
  link: string; // pagina op mapillary.com
  plaats: string; // startpunt in de buurt, alleen getoond na het onthullen
  land: string;
}

interface MlyBeeld {
  id: string;
  is_pano?: boolean;
  thumb_2048_url?: string;
  computed_geometry?: { coordinates: [number, number] };
  geometry?: { coordinates: [number, number] };
  creator?: { username?: string };
}

/** Zoekvak rond een startpunt, met wat willekeur zodat het niet steeds het centrum is. */
export function zoekVak(
  lat: number,
  lon: number,
  rnd: () => number = Math.random,
  spreid = 0.12,
  half = 0.012,
): [number, number, number, number] {
  const la = Math.max(-84, Math.min(84, lat + (rnd() * 2 - 1) * spreid));
  const lo = lon + (rnd() * 2 - 1) * spreid;
  return [lo - half, la - half, lo + half, la + half];
}

/** Kies een bruikbaar beeld uit een Mapillary-antwoord: liefst 360°, met coördinaten en een afbeelding. */
export function kiesBeeld(data: MlyBeeld[], rnd: () => number = Math.random): MlyBeeld | null {
  const ok = data.filter((b) => b.thumb_2048_url && (b.computed_geometry ?? b.geometry));
  const pano = ok.filter((b) => b.is_pano);
  const lijst = pano.length ? pano : [];
  return lijst.length ? lijst[Math.floor(rnd() * lijst.length)]! : null;
}

/** Zoekt een willekeurig 360°-straatbeeld rond willekeurige startpunten. Gooit een fout als het na een aantal pogingen niet lukt. */
export async function zoekPlek(
  plekken: [string, string, number, number][],
  token = MAPILLARY_TOKEN,
  opts: { pogingen?: number; rnd?: () => number; fetchFn?: typeof fetch; vermijd?: string[] } = {},
): Promise<RaadPlek> {
  const { pogingen = 12, rnd = Math.random, fetchFn = fetch, vermijd = [] } = opts;
  if (!token) throw new Error("geen-sleutel");
  for (let p = 0; p < pogingen; p++) {
    const start = plekken[Math.floor(rnd() * plekken.length)]!;
    if (vermijd.includes(start[0]) && p < pogingen - 2) continue;
    const vak = zoekVak(start[2], start[3], rnd);
    const u = `${MAPILLARY_API}?access_token=${encodeURIComponent(token)}&fields=id,is_pano,thumb_2048_url,computed_geometry,geometry,creator&is_pano=true&limit=25&bbox=${vak.map((v) => v.toFixed(5)).join(",")}`;
    let json: { data?: MlyBeeld[] } | null = null;
    try {
      const r = await fetchFn(u);
      if (r.status === 401 || r.status === 403) throw new Error("sleutel-fout");
      if (r.ok) json = await r.json();
    } catch (e) {
      if (e instanceof Error && e.message === "sleutel-fout") throw e;
    }
    const b = kiesBeeld(json?.data ?? [], rnd);
    if (!b) continue;
    const [lon, lat] = (b.computed_geometry ?? b.geometry)!.coordinates;
    return {
      id: b.id,
      lat,
      lon,
      beeld: b.thumb_2048_url!,
      pano: !!b.is_pano,
      maker: b.creator?.username ?? "",
      link: `https://www.mapillary.com/app/?pKey=${b.id}`,
      plaats: start[0],
      land: start[1],
    };
  }
  throw new Error("niets-gevonden");
}
