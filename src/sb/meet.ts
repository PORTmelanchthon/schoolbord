/** Geodriehoek en gradenboog als overlay: browser-veilige meetkunde (gedeeld met tests). */
export type MeetVorm = "geo" | "boog";
export interface MeetStand { vorm: MeetVorm; x: number; y: number; rot: number; arm: number }
type P = [number, number];

/** Geodriehoek: schuine zijde 2·HALF breed, nulpunt in het midden, rechte hoek op HALF erboven. */
export const HALF = 260;
export const EENHEID = 26; // px per schaaldeel (scherm, niet op ware grootte)
export const BOOG_R = 220;

export function naarWereld(s: MeetStand, [lx, ly]: P): P {
  const a = (s.rot * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a);
  return [s.x + lx * c - ly * n, s.y + lx * n + ly * c];
}
export function naarLokaal(s: MeetStand, [wx, wy]: P): P {
  const a = (-s.rot * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), dx = wx - s.x, dy = wy - s.y;
  return [dx * c - dy * n, dx * n + dy * c];
}

/** Eindpunt van de arm van de gradenboog (0° = rechts, 90° = recht omhoog), lokaal. */
export function armPunt(graden: number, lengte: number): P {
  const a = (graden * Math.PI) / 180;
  return [Math.cos(a) * lengte, -Math.sin(a) * lengte];
}

/** Draaihoek naar hele graden; binnen 2° van een veelvoud van 15° klikt hij daarop vast. */
export function rondDraai(graden: number): number {
  const g = Math.round(graden), v = Math.round(graden / 15) * 15;
  return Math.abs(graden - v) <= 2 ? v : g;
}

/** Randen waarlangs de stift kan snappen, in wereldcoördinaten. */
export function randen(s: MeetStand): [P, P][] {
  const lok: [P, P][] = s.vorm === "geo"
    ? [[[-HALF, 0], [HALF, 0]], [[-HALF, 0], [0, -HALF]], [[0, -HALF], [HALF, 0]]]
    : [[[-BOOG_R - 10, 0], [BOOG_R + 10, 0]], [[0, 0], armPunt(s.arm, BOOG_R + 60)]];
  return lok.map(([a, b]) => [naarWereld(s, a), naarWereld(s, b)]);
}

/** Loodrechte projectie van p op de lijn door a en b, met de afstand ernaartoe en of hij binnen het segment valt. */
export function projecteer(p: P, a: P, b: P): { punt: P; afstand: number; t: number } {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
  const punt: P = [a[0] + t * dx, a[1] + t * dy];
  return { punt, afstand: Math.hypot(p[0] - punt[0], p[1] - punt[1]), t };
}

/** Rand om langs te tekenen als de stift dichtbij begint, anders null. */
export function snapRand(s: MeetStand, p: P, marge = 28): [P, P] | null {
  let best: [P, P] | null = null, min = marge;
  for (const r of randen(s)) {
    const { afstand, t } = projecteer(p, r[0], r[1]);
    if (t > -0.05 && t < 1.05 && afstand < min) { min = afstand; best = r; }
  }
  return best;
}

/** Hoek van de lijn t.o.v. horizontaal, 0–179°. */
export const draaiHoek = (rot: number) => ((Math.round(-rot) % 180) + 180) % 180;
