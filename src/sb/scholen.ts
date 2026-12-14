/** Browser-safe schoolpresets: logo, logokleur (balk) en huisstijl (thema = primaire kleur, accent). */
import melanchthon from "@/assets/logo-melanchthon-v2.png";
import schiebroek from "@/assets/logo-schiebroek-v2.png";
import bergschenhoek from "@/assets/logo-bergschenhoek-v2.png";
import port from "@/assets/logo-port-wit.png";
// Officiële logo's van melanchthon.nl, zonder het gekleurde blok rechts (dat is de accentkleur).
import blesewic from "@/assets/scholen/de-blesewic.svg";
import berkroden from "@/assets/scholen/berkroden.svg";
import businessSchool from "@/assets/scholen/business-school.svg";
import kralingen from "@/assets/scholen/kralingen.svg";
import schiebroekHv from "@/assets/scholen/schiebroek.svg";
import wilgenplaslaan from "@/assets/scholen/wilgenplaslaan.svg";

export const SCHOLEN = [
  { id: "melanchthon", naam: "Melanchthon", logo: melanchthon, balk: "#1F4673", thema: "#1F4673", accent: "#5FA3DB", bg: "fris" },
  { id: "schiebroek", naam: "Mavo Schiebroek", logo: schiebroek, balk: "#62256C", thema: "#62256C", accent: "#F69320", bg: "fris" },
  { id: "bergschenhoek", naam: "Bergschenhoek", logo: bergschenhoek, balk: "#E7A830", thema: "#B9442A", accent: "#E9593A", bg: "fris" },
  { id: "port", naam: "PORT", logo: port, balk: "#E69735", thema: "#A85A0C", accent: "#E69735", bg: "fris" },
  { id: "blesewic", naam: "De Blesewic", logo: blesewic, balk: "#62136D", thema: "#62136D", accent: "#EF3A5D", bg: "fris" },
  { id: "berkroden", naam: "Berkroden", logo: berkroden, balk: "#AC91C1", thema: "#6B4C8F", accent: "#9371AD", bg: "fris" },
  { id: "business-school", naam: "Business School", logo: businessSchool, balk: "#F58220", thema: "#B4540A", accent: "#EF3A5D", bg: "fris" },
  { id: "kralingen", naam: "Kralingen", logo: kralingen, balk: "#00AEEF", thema: "#00447C", accent: "#00447C", bg: "fris" },
  { id: "schiebroek-havovwo", naam: "Schiebroek", logo: schiebroekHv, balk: "#B6037A", thema: "#B6037A", accent: "#F39200", bg: "fris" },
  { id: "wilgenplaslaan", naam: "Wilgenplaslaan", logo: wilgenplaslaan, balk: "#0081C8", thema: "#00639A", accent: "#44C8F5", bg: "fris" },
] as const;
export const DEFAULT_SCHOOL = "melanchthon";
export const findSchool = (id: string | null | undefined) => SCHOLEN.find((s) => s.id === id);
