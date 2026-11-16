export type Vak = "natuurkunde" | "scheikunde";
export type Onderwerp = "krachten" | "beweging" | "elektriciteit" | "licht" | "golven" | "atomen" | "reacties" | "stoffen";
export interface Proef { id: string; naam: string; onderwerp: Onderwerp; url: string }

export const ONDERWERPEN: Record<Vak, { id: Onderwerp; naam: string }[]> = {
  natuurkunde: [
    { id: "krachten", naam: "Krachten" }, { id: "beweging", naam: "Beweging & energie" }, { id: "elektriciteit", naam: "Elektriciteit" },
    { id: "licht", naam: "Licht" }, { id: "golven", naam: "Trillingen & golven" },
  ],
  scheikunde: [
    { id: "atomen", naam: "Atomen & moleculen" }, { id: "reacties", naam: "Reacties" }, { id: "stoffen", naam: "Stoffen & oplossingen" },
  ],
};

const phet = (s: string) => `https://phet.colorado.edu/sims/html/${s}/latest/${s}_all.html?locale=nl`;

export const PROEVEN: Record<Vak, Proef[]> = {
  natuurkunde: [
    { id: "balans", naam: "Balans & hefboom", onderwerp: "krachten", url: phet("balancing-act") },
    { id: "zwaartekracht", naam: "Zwaartekracht", onderwerp: "krachten", url: phet("gravity-force-lab-basics") },
    { id: "dichtheid", naam: "Dichtheid", onderwerp: "krachten", url: phet("density") },
    { id: "krachtbeweging", naam: "Kracht & beweging", onderwerp: "beweging", url: phet("forces-and-motion-basics") },
    { id: "worp", naam: "Schuine worp", onderwerp: "beweging", url: phet("projectile-motion") },
    { id: "skate", naam: "Skatebaan (energie)", onderwerp: "beweging", url: phet("energy-skate-park-basics") },
    { id: "kring", naam: "Stroomkring bouwen", onderwerp: "elektriciteit", url: phet("circuit-construction-kit-dc") },
    { id: "ohm", naam: "Wet van Ohm", onderwerp: "elektriciteit", url: phet("ohms-law") },
    { id: "breking", naam: "Lichtbreking", onderwerp: "licht", url: phet("bending-light") },
    { id: "lens", naam: "Lenzen", onderwerp: "licht", url: phet("geometric-optics-basics") },
    { id: "slinger", naam: "Slinger", onderwerp: "golven", url: phet("pendulum-lab") },
    { id: "golf", naam: "Golf aan een touw", onderwerp: "golven", url: phet("wave-on-a-string") },
  ],
  scheikunde: [
    { id: "atoom", naam: "Bouw een atoom", onderwerp: "atomen", url: phet("build-an-atom") },
    { id: "molecuul", naam: "Moleculen bouwen", onderwerp: "atomen", url: phet("build-a-molecule") },
    { id: "vorm", naam: "Molecuulvormen", onderwerp: "atomen", url: phet("molecule-shapes-basics") },
    { id: "reactie", naam: "Reacties kloppend maken", onderwerp: "reacties", url: phet("balancing-chemical-equations") },
    { id: "ph", naam: "pH-schaal", onderwerp: "reacties", url: phet("ph-scale-basics") },
    { id: "fasen", naam: "Fasen van stoffen", onderwerp: "stoffen", url: phet("states-of-matter-basics") },
    { id: "concentratie", naam: "Concentratie", onderwerp: "stoffen", url: phet("concentration") },
  ],
};
