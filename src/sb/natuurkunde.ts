export type Onderwerp = "krachten" | "beweging" | "elektriciteit" | "licht" | "golven" | "warmte";
export interface Proef { id: string; naam: string; onderwerp: Onderwerp; bron: "PhET" | "Walter Fendt"; url: string }

export const ONDERWERPEN: { id: Onderwerp; naam: string }[] = [
  { id: "krachten", naam: "Krachten" }, { id: "beweging", naam: "Beweging" }, { id: "elektriciteit", naam: "Elektriciteit" },
  { id: "licht", naam: "Licht" }, { id: "golven", naam: "Trillingen & geluid" }, { id: "warmte", naam: "Stoffen & warmte" },
];

const phet = (s: string) => `https://phet.colorado.edu/sims/html/${s}/latest/${s}_all.html?locale=nl`;
const wf = (s: string) => `https://www.walter-fendt.de/html5/phnl/${s}_nl.htm`;

export const PROEVEN: Proef[] = [
  { id: "balans", naam: "Balans & hefboom", onderwerp: "krachten", bron: "PhET", url: phet("balancing-act") },
  { id: "hefboom", naam: "De hefboom", onderwerp: "krachten", bron: "Walter Fendt", url: wf("lever") },
  { id: "katrol", naam: "Katrollen", onderwerp: "krachten", bron: "Walter Fendt", url: wf("pulleysystem") },
  { id: "helling", naam: "Hellend vlak", onderwerp: "krachten", bron: "Walter Fendt", url: wf("inclinedplane") },
  { id: "resultante", naam: "Krachten optellen", onderwerp: "krachten", bron: "Walter Fendt", url: wf("resultant") },
  { id: "krachtbeweging", naam: "Kracht & beweging", onderwerp: "beweging", bron: "PhET", url: phet("forces-and-motion-basics") },
  { id: "versnelling", naam: "Versnelde beweging", onderwerp: "beweging", bron: "Walter Fendt", url: wf("acceleration") },
  { id: "worp", naam: "Schuine worp", onderwerp: "beweging", bron: "PhET", url: phet("projectile-motion") },
  { id: "kring", naam: "Stroomkring bouwen", onderwerp: "elektriciteit", bron: "PhET", url: phet("circuit-construction-kit-dc") },
  { id: "ohm", naam: "Wet van Ohm", onderwerp: "elektriciteit", bron: "PhET", url: phet("ohms-law") },
  { id: "breking", naam: "Lichtbreking", onderwerp: "licht", bron: "PhET", url: phet("bending-light") },
  { id: "lens", naam: "Lenzen", onderwerp: "licht", bron: "PhET", url: phet("geometric-optics-basics") },
  { id: "slinger", naam: "Slinger", onderwerp: "golven", bron: "PhET", url: phet("pendulum-lab") },
  { id: "golf", naam: "Golf aan een touw", onderwerp: "golven", bron: "PhET", url: phet("wave-on-a-string") },
  { id: "fasen", naam: "Fasen van stoffen", onderwerp: "warmte", bron: "PhET", url: phet("states-of-matter-basics") },
  { id: "dichtheid", naam: "Dichtheid", onderwerp: "warmte", bron: "PhET", url: phet("density") },
];
