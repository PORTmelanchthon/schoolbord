/** Browser-safe data voor beta-vakwidgets (periodiek systeem, tijdvakken). */
export type ElCat = "alkali" | "aardalkali" | "overgang" | "metaal" | "halfmetaal" | "nietmetaal" | "halogeen" | "edelgas" | "lanthanide" | "actinide";
export const CAT_NAAM: Record<ElCat, string> = { alkali: "Alkalimetalen", aardalkali: "Aardalkalimetalen", overgang: "Overgangsmetalen", metaal: "Overige metalen", halfmetaal: "Halfmetalen", nietmetaal: "Niet-metalen", halogeen: "Halogenen", edelgas: "Edelgassen", lanthanide: "Lanthaniden", actinide: "Actiniden" };
const RAW = "H Waterstof|He Helium|Li Lithium|Be Beryllium|B Boor|C Koolstof|N Stikstof|O Zuurstof|F Fluor|Ne Neon|Na Natrium|Mg Magnesium|Al Aluminium|Si Silicium|P Fosfor|S Zwavel|Cl Chloor|Ar Argon|K Kalium|Ca Calcium|Sc Scandium|Ti Titanium|V Vanadium|Cr Chroom|Mn Mangaan|Fe IJzer|Co Kobalt|Ni Nikkel|Cu Koper|Zn Zink|Ga Gallium|Ge Germanium|As Arseen|Se Seleen|Br Broom|Kr Krypton|Rb Rubidium|Sr Strontium|Y Yttrium|Zr Zirkonium|Nb Niobium|Mo Molybdeen|Tc Technetium|Ru Ruthenium|Rh Rodium|Pd Palladium|Ag Zilver|Cd Cadmium|In Indium|Sn Tin|Sb Antimoon|Te Telluur|I Jood|Xe Xenon|Cs Cesium|Ba Barium|La Lanthaan|Ce Cerium|Pr Praseodymium|Nd Neodymium|Pm Promethium|Sm Samarium|Eu Europium|Gd Gadolinium|Tb Terbium|Dy Dysprosium|Ho Holmium|Er Erbium|Tm Thulium|Yb Ytterbium|Lu Lutetium|Hf Hafnium|Ta Tantaal|W Wolfraam|Re Renium|Os Osmium|Ir Iridium|Pt Platina|Au Goud|Hg Kwik|Tl Thallium|Pb Lood|Bi Bismut|Po Polonium|At Astaat|Rn Radon|Fr Francium|Ra Radium|Ac Actinium|Th Thorium|Pa Protactinium|U Uranium|Np Neptunium|Pu Plutonium|Am Americium|Cm Curium|Bk Berkelium|Cf Californium|Es Einsteinium|Fm Fermium|Md Mendelevium|No Nobelium|Lr Lawrencium|Rf Rutherfordium|Db Dubnium|Sg Seaborgium|Bh Bohrium|Hs Hassium|Mt Meitnerium|Ds Darmstadtium|Rg Roentgenium|Cn Copernicium|Nh Nihonium|Fl Flerovium|Mc Moscovium|Lv Livermorium|Ts Tennessine|Og Oganesson";
const TOEPASSING: Record<number, string> = { 1: "brandstofcel", 2: "ballonnen", 6: "potlood, diamant", 7: "78% van de lucht", 8: "ademhaling", 10: "lichtreclame", 11: "keukenzout", 13: "blikjes, folie", 14: "computerchips", 17: "zwembad", 20: "botten, kalk", 26: "staal", 29: "elektriciteitsdraad", 30: "verzinken", 47: "sieraden", 50: "soldeer", 53: "ontsmetten", 78: "katalysator", 79: "sieraden", 80: "oude thermometers", 82: "accu's", 92: "kernenergie" };
export const ELEMENTEN: [string, string, string | undefined][] = RAW.split("|").map((s, i) => { const [sym, ...n] = s.split(" "); return [sym, n.join(" "), TOEPASSING[i + 1]]; });

/** [rij, kolom] in een 18×10 raster (rij 9/10 = lanthaniden/actiniden). */
export function elementPos(z: number): [number, number] {
  if (z === 1) return [1, 1];
  if (z === 2) return [1, 18];
  if (z >= 57 && z <= 71) return [9, z - 57 + 3];
  if (z >= 89 && z <= 103) return [10, z - 89 + 3];
  const starts = [[3, 2], [11, 3], [19, 4], [37, 5], [55, 6], [87, 7]] as const;
  let p = 2, s = 3;
  for (const [st, per] of starts) if (z >= st) { s = st; p = per; }
  const i = z - s;
  if (p <= 3) return [p, i < 2 ? i + 1 : i + 11];
  if (p <= 5) return [p, i + 1];
  // perioden 6/7: na de f-reeks
  return [p, i < 2 ? i + 1 : i - 14 + 1 + 0 > 2 ? i - 14 + 1 : 3];
}
const NIETMET = [1, 6, 7, 8, 15, 16, 34];
const HALF = [5, 14, 32, 33, 51, 52];
export function elementCat(z: number): ElCat {
  if (z >= 57 && z <= 71) return "lanthanide";
  if (z >= 89 && z <= 103) return "actinide";
  if ([2, 10, 18, 36, 54, 86, 118].includes(z)) return "edelgas";
  if ([9, 17, 35, 53, 85, 117].includes(z)) return "halogeen";
  if (NIETMET.includes(z)) return "nietmetaal";
  if (HALF.includes(z)) return "halfmetaal";
  if ([3, 11, 19, 37, 55, 87].includes(z)) return "alkali";
  if ([4, 12, 20, 38, 56, 88].includes(z)) return "aardalkali";
  const kol = elementPos(z)[1];
  return kol >= 3 && kol <= 12 ? "overgang" : "metaal";
}

export const TIJDVAKKEN = [
  { naam: "jagers en boeren", periode: "tot 3000 v.Chr.", kenmerken: ["Jagers-verzamelaars leven nomadisch", "Landbouwrevolutie: boeren gaan op één plek wonen", "Ontstaan van de eerste steden"], tot: -3000 },
  { naam: "Grieken en Romeinen", periode: "3000 v.Chr. – 500 n.Chr.", kenmerken: ["Griekse stadstaten en democratie in Athene", "Groei van het Romeinse Rijk", "Verspreiding van het christendom"], tot: 500 },
  { naam: "monniken en ridders", periode: "500 – 1000", kenmerken: ["Hofstelsel en horigheid", "Leenstelsel", "Verspreiding christendom door monniken"], tot: 1000 },
  { naam: "steden en staten", periode: "1000 – 1500", kenmerken: ["Opkomst van handel en steden", "Kruistochten", "Vorsten krijgen meer macht"], tot: 1500 },
  { naam: "ontdekkers en hervormers", periode: "1500 – 1600", kenmerken: ["Ontdekkingsreizen", "Renaissance en humanisme", "Reformatie"], tot: 1600 },
  { naam: "regenten en vorsten", periode: "1600 – 1700", kenmerken: ["Gouden Eeuw van de Republiek", "Absolute vorsten", "Wetenschappelijke revolutie"], tot: 1700 },
  { naam: "pruiken en revoluties", periode: "1700 – 1800", kenmerken: ["Verlichting", "Slavenhandel en plantages", "Franse Revolutie"], tot: 1800 },
  { naam: "burgers en stoommachines", periode: "1800 – 1900", kenmerken: ["Industriële revolutie", "Sociale kwestie", "Imperialisme en emancipatie"], tot: 1900 },
  { naam: "wereldoorlogen", periode: "1900 – 1950", kenmerken: ["Eerste en Tweede Wereldoorlog", "Crisis van de jaren '30", "Holocaust en totalitaire staten"], tot: 1950 },
  { naam: "televisie en computer", periode: "1950 – nu", kenmerken: ["Koude Oorlog", "Dekolonisatie", "Welvaart, televisie en internet"], tot: Infinity },
];
/** Tijdvaknummer (1-10) bij een jaartal (negatief = v.Chr.). */
export const tijdvakVoor = (jaar: number) => TIJDVAKKEN.findIndex((t) => jaar < t.tot) + 1;
