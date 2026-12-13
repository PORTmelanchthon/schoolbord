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

/** Punten per ronde: binnen 25 km de volle 1000, daarna zakt het geleidelijk (500 km ≈ 850, 2000 km ≈ 520, 4000 km ≈ 260). */
export function punten(km: number): number {
  if (!Number.isFinite(km) || km < 0) return 0;
  if (km <= 25) return MAX_PUNTEN;
  return Math.round(MAX_PUNTEN * Math.exp(-(km - 25) / 3000));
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
// De client token (app "Schoolbord" op mapillary.com) geeft alleen leesrechten en mag daarom in de site staan.
// Te vervangen via VITE_MAPILLARY_TOKEN.
const STANDAARD_TOKEN = "MLY|40642862652026743|69b622eea20e64866acb663140650c4c";
export const MAPILLARY_TOKEN: string =
  (import.meta.env?.["VITE_MAPILLARY_TOKEN"] as string | undefined) || STANDAARD_TOKEN;
export const MAPILLARY_API = "https://graph.mapillary.com/images";

export interface RaadPlek {
  id: string;
  lat: number;
  lon: number;
  beeld: string; // equirectangulaire 360°-foto, 2048 px (snel)
  groot?: string | undefined; // origineel, voor scherpte op grote schermen
  kijk?: number | undefined; // beginrichting van de kijker (graden), bv. naar het bekende gebouw
  bekend?: boolean | undefined; // plaats is een bekend gebouw (niet alleen 'in de buurt van')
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
  thumb_original_url?: string;
  compass_angle?: number;
  computed_geometry?: { coordinates: [number, number] };
  geometry?: { coordinates: [number, number] };
  creator?: { username?: string };
}

export type Niveau = "bekend" | "stad" | "overal";
export const NIVEAUS: { id: Niveau; naam: string; uitleg: string; spreid: number; half: number }[] =
  [
    {
      id: "bekend",
      naam: "Bekende plekken",
      uitleg: "Bij een wereldwonder of bekend gebouw",
      spreid: 0,
      half: 0.0025,
    },
    { id: "stad", naam: "Steden", uitleg: "Midden in een stad", spreid: 0.015, half: 0.005 },
    {
      id: "overal",
      naam: "Overal",
      uitleg: "Ook landweggetjes, het moeilijkst",
      spreid: 0.12,
      half: 0.012,
    },
  ];

/** Kompasrichting (0 = noord, 90 = oost) van a naar b, in graden. */
export function richting(a: LatLon, b: LatLon): number {
  const r = Math.PI / 180;
  const y = Math.sin((b[1] - a[1]) * r) * Math.cos(b[0] * r);
  const x =
    Math.cos(a[0] * r) * Math.sin(b[0] * r) -
    Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos((b[1] - a[1]) * r);
  return (((Math.atan2(y, x) / r) % 360) + 360) % 360;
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

async function probeer(
  start: [string, string, number, number],
  token: string,
  rnd: () => number,
  fetchFn: typeof fetch,
  niveau: Niveau,
): Promise<RaadPlek | null> {
  const n = NIVEAUS.find((x) => x.id === niveau) ?? NIVEAUS[2]!;
  const vak = zoekVak(start[2], start[3], rnd, n.spreid, n.half);
  const u = `${MAPILLARY_API}?access_token=${encodeURIComponent(token)}&fields=id,is_pano,thumb_2048_url,thumb_original_url,compass_angle,computed_geometry,geometry,creator&is_pano=true&limit=25&bbox=${vak.map((v) => v.toFixed(5)).join(",")}`;
  let json: { data?: MlyBeeld[] } | null = null;
  try {
    const r = await fetchFn(u, { referrerPolicy: "no-referrer" });
    if (r.status === 401 || r.status === 403) throw new Error("sleutel-fout");
    if (r.ok) json = await r.json();
  } catch (e) {
    if (e instanceof Error && e.message === "sleutel-fout") throw e;
  }
  const b = kiesBeeld(json?.data ?? [], rnd);
  if (!b) return null;
  const [lon, lat] = (b.computed_geometry ?? b.geometry)!.coordinates;
  // Het midden van een Mapillary-360°-foto wijst naar compass_angle; in onze kijker is dat beginrichting 180.
  const kijk =
    niveau === "bekend" && typeof b.compass_angle === "number"
      ? 180 + richting([lat, lon], [start[2], start[3]]) - b.compass_angle
      : undefined;
  return {
    kijk,
    bekend: niveau === "bekend",
    id: b.id,
    lat,
    lon,
    beeld: b.thumb_2048_url!,
    groot: b.thumb_original_url,
    pano: !!b.is_pano,
    maker: b.creator?.username ?? "",
    link: `https://www.mapillary.com/app/?pKey=${b.id}`,
    plaats: start[0],
    land: start[1],
  };
}

/** Zoekt een willekeurig 360°-straatbeeld rond willekeurige startpunten (een paar tegelijk, de eerste die iets vindt wint). */
export async function zoekPlek(
  plekken: [string, string, number, number][],
  token = MAPILLARY_TOKEN,
  opts: {
    rondes?: number;
    tegelijk?: number;
    rnd?: () => number;
    fetchFn?: typeof fetch;
    vermijd?: string[];
    niveau?: Niveau;
  } = {},
): Promise<RaadPlek> {
  const {
    rondes = 4,
    tegelijk = 4,
    rnd = Math.random,
    fetchFn = (...a) => fetch(...a),
    vermijd = [],
    niveau = "overal",
  } = opts;
  if (!token) throw new Error("geen-sleutel");
  // Spreiding: liefst geen plaats of land dat dit spel al langskwam.
  const nieuwLand = plekken.filter((p) => !vermijd.includes(p[0]) && !vermijd.includes(p[1]));
  const kandidaten =
    nieuwLand.length >= tegelijk ? nieuwLand : plekken.filter((p) => !vermijd.includes(p[0]));
  const bron = kandidaten.length >= tegelijk ? kandidaten : plekken;
  for (let r = 0; r < rondes; r++) {
    const starts = Array.from({ length: tegelijk }, () => bron[Math.floor(rnd() * bron.length)]!);
    const gevonden = await new Promise<RaadPlek | null>((klaar, mis) => {
      let open = starts.length;
      for (const s of starts) {
        probeer(s, token, rnd, fetchFn, niveau).then(
          (p) => {
            if (p) klaar(p);
            else if (--open === 0) klaar(null);
          },
          (e) => mis(e),
        );
      }
    });
    if (gevonden) return gevonden;
  }
  throw new Error("niets-gevonden");
}

/** Verse afbeeldings-URL voor een bewaarde plek (Mapillary-links verlopen na een tijd). */
export async function verversBeeld(
  id: string,
  token = MAPILLARY_TOKEN,
  fetchFn: typeof fetch = (...a) => fetch(...a),
): Promise<{ beeld: string; groot?: string | undefined } | null> {
  try {
    const r = await fetchFn(
      `https://graph.mapillary.com/${encodeURIComponent(id)}?access_token=${encodeURIComponent(token)}&fields=thumb_2048_url,thumb_original_url`,
      { referrerPolicy: "no-referrer" },
    );
    if (!r.ok) return null;
    const j = (await r.json()) as { thumb_2048_url?: string; thumb_original_url?: string };
    return j.thumb_2048_url ? { beeld: j.thumb_2048_url, groot: j.thumb_original_url } : null;
  } catch {
    return null;
  }
}
