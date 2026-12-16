/** Noten lezen: logica zonder React (testbaar). Nederlandse notennamen: C D E F G A B, Cis/Des, Es, As, Bes. */

export type Sleutel = "g" | "f";
export type Teken = -1 | 0 | 1; // mol, geen, kruis

export interface Noot {
  /** 0 = C … 6 = B */
  letter: number;
  octaaf: number;
  teken: Teken;
  sleutel: Sleutel;
}

export const LETTERS = ["C", "D", "E", "F", "G", "A", "B"] as const;
const MOL = ["Ces", "Des", "Es", "Fes", "Ges", "As", "Bes"] as const;

export interface Niveau {
  id: string;
  naam: string;
  uitleg: string;
  sleutels: Sleutel[];
  tekens: boolean;
}

export const NIVEAUS: Niveau[] = [
  {
    id: "basis-g",
    naam: "Basis G",
    uitleg: "G-sleutel, zonder kruizen en mollen",
    sleutels: ["g"],
    tekens: false,
  },
  {
    id: "expert-g",
    naam: "Expert G",
    uitleg: "G-sleutel, met kruizen en mollen",
    sleutels: ["g"],
    tekens: true,
  },
  {
    id: "basis-f",
    naam: "Basis F",
    uitleg: "F-sleutel, zonder kruizen en mollen",
    sleutels: ["f"],
    tekens: false,
  },
  {
    id: "expert-f",
    naam: "Expert F",
    uitleg: "F-sleutel, met kruizen en mollen",
    sleutels: ["f"],
    tekens: true,
  },
  {
    id: "pro",
    naam: "Pro",
    uitleg: "G- en F-sleutel door elkaar, met kruizen en mollen",
    sleutels: ["g", "f"],
    tekens: true,
  },
];

export const niveau = (id: unknown) => NIVEAUS.find((n) => n.id === id) ?? NIVEAUS[0]!;

/** Diatonische stap van de onderste balklijn: G-sleutel E4, F-sleutel G2. */
const ONDERLIJN: Record<Sleutel, number> = { g: 4 * 7 + 2, f: 2 * 7 + 4 };

/** Plek op de balk: 0 = onderste lijn, 1 = eerste tussenruimte, 8 = bovenste lijn. */
export const balkPlek = (n: Pick<Noot, "letter" | "octaaf" | "sleutel">) =>
  n.octaaf * 7 + n.letter - ONDERLIJN[n.sleutel];

/** Bereik per aantal hulplijnen: 0 = net onder/boven de balk, 1 of 2 = met hulplijnen. */
export function bereik(hulplijnen: number): [number, number] {
  const h = Math.max(0, Math.min(2, Math.round(hulplijnen)));
  return [-1 - 2 * h + (h ? 1 : 0), 9 + 2 * h - (h ? 1 : 0)];
}

export function naam(n: Pick<Noot, "letter" | "teken">) {
  const l = LETTERS[n.letter]!;
  if (n.teken === 1) return `${l}is`;
  if (n.teken === -1) return MOL[n.letter]!;
  return l;
}

/** Hulplijnen die bij een plek horen (plekken van de lijnen, dus even getallen). */
export function hulplijnen(plek: number): number[] {
  const r: number[] = [];
  for (let p = -2; p >= plek; p -= 2) r.push(p);
  for (let p = 10; p <= plek; p += 2) r.push(p);
  return r;
}

const HALVE = [0, 2, 4, 5, 7, 9, 11];
export const midi = (n: Pick<Noot, "letter" | "octaaf" | "teken">) =>
  12 * (n.octaaf + 1) + HALVE[n.letter]! + n.teken;
export const frequentie = (n: Pick<Noot, "letter" | "octaaf" | "teken">) =>
  440 * Math.pow(2, (midi(n) - 69) / 12);

/** Eis, Bis, Fes en Ces: zelden in de les, daarom apart aan te zetten. */
export const isZeldzaam = (letter: number, teken: Teken) =>
  (teken === 1 && (letter === 2 || letter === 6)) ||
  (teken === -1 && (letter === 3 || letter === 0));

export interface Opties {
  niveau: string;
  hulplijnen: number;
  zeldzaam: boolean;
}

export function nieuweNoot(o: Opties, vorige: Noot | null, rnd: () => number = Math.random): Noot {
  const nv = niveau(o.niveau);
  const [lo, hi] = bereik(o.hulplijnen);
  for (let poging = 0; poging < 50; poging++) {
    const sleutel = nv.sleutels[Math.floor(rnd() * nv.sleutels.length)]!;
    const plek = lo + Math.floor(rnd() * (hi - lo + 1));
    const d = ONDERLIJN[sleutel] + plek;
    const letter = d % 7,
      octaaf = Math.floor(d / 7);
    let teken: Teken = 0;
    if (nv.tekens) {
      const t = rnd();
      teken = t < 0.25 ? 1 : t < 0.5 ? -1 : 0; // ongeveer de helft met een kruis of mol
    }
    if (teken && !o.zeldzaam && isZeldzaam(letter, teken)) continue;
    const n: Noot = { letter, octaaf, teken, sleutel };
    if (vorige && naam(vorige) === naam(n)) continue;
    return n;
  }
  return { letter: 0, octaaf: 5, teken: 0, sleutel: nv.sleutels[0]! };
}

/** Antwoordknoppen in rijen: kruizen, stamtonen, mollen (per kolom dezelfde letter). */
export function knoppen(o: Opties): {
  rijen: ({ naam: string; letter: number; teken: Teken } | null)[][];
} {
  const nv = niveau(o.niveau);
  const rij = (teken: Teken) =>
    LETTERS.map((_, letter) =>
      teken && !o.zeldzaam && isZeldzaam(letter, teken)
        ? null
        : { naam: naam({ letter, teken }), letter, teken },
    );
  return { rijen: nv.tekens ? [rij(1), rij(0), rij(-1)] : [rij(0)] };
}
