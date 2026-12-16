/** Klok: rekenwerk zonder React (testbaar). */

const GETAL = ["", "één", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf", "twaalf", "dertien", "veertien"];

/** Tijd zoals je hem in het Nederlands zegt, afgerond op hele 5 minuten: "kwart over drie", "vijf voor half vier".
 *  Afronden houdt het natuurlijk ("veertien over half vier" zegt niemand); 3:58 wordt dus "vier uur". */
export function tijdInWoorden(uur: number, minuut: number): string {
  const totaal = Math.round((uur * 60 + minuut) / 5) * 5;
  uur = Math.floor(totaal / 60);
  const m = ((totaal % 60) + 60) % 60;
  const h = (n: number) => { const x = ((n % 12) + 12) % 12; return GETAL[x === 0 ? 12 : x]!; };
  const nu = h(uur), straks = h(uur + 1);
  if (m === 0) return `${nu} uur`;
  if (m === 15) return `kwart over ${nu}`;
  if (m === 30) return `half ${straks}`;
  if (m === 45) return `kwart voor ${straks}`;
  if (m < 15) return `${GETAL[m]} over ${nu}`;
  if (m < 30) return `${GETAL[30 - m]} voor half ${straks}`;
  if (m < 45) return `${GETAL[m - 30]} over half ${straks}`;
  return `${GETAL[60 - m]} voor ${straks}`;
}

const DAGEN = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

/** "woensdag 16 december" */
export function datumTekst(d: Date): string {
  return `${DAGEN[d.getDay()]} ${d.getDate()} ${MAANDEN[d.getMonth()]}`;
}

/** Hoeken van de wijzers in graden (0 = 12 uur, met de klok mee). */
export function wijzerHoeken(d: Date): { uur: number; minuut: number; seconde: number } {
  const s = d.getSeconds();
  const m = d.getMinutes() + s / 60;
  const h = (d.getHours() % 12) + m / 60;
  return { uur: h * 30, minuut: m * 6, seconde: s * 6 };
}
