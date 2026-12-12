/** Browser-safe schoolpresets: logo, logokleur (balk) en huisstijl (thema = primaire kleur, accent). */
import melanchthon from "@/assets/logo-melanchthon-v2.png";
import schiebroek from "@/assets/logo-schiebroek-v2.png";
import bergschenhoek from "@/assets/logo-bergschenhoek-v2.png";
import port from "@/assets/logo-port-wit.png";

export const SCHOLEN = [
  { id: "melanchthon", naam: "Melanchthon", logo: melanchthon, balk: "#1F4673", thema: "#1F4673", accent: "#5FA3DB", bg: "fris" },
  { id: "schiebroek", naam: "Mavo Schiebroek", logo: schiebroek, balk: "#62256C", thema: "#62256C", accent: "#F69320", bg: "fris" },
  { id: "bergschenhoek", naam: "Bergschenhoek", logo: bergschenhoek, balk: "#E7A830", thema: "#B9442A", accent: "#E9593A", bg: "fris" },
  { id: "port", naam: "PORT", logo: port, balk: "#E69735", thema: "#A85A0C", accent: "#E69735", bg: "fris" },
] as const;
export const DEFAULT_SCHOOL = "melanchthon";
export const findSchool = (id: string | null | undefined) => SCHOLEN.find((s) => s.id === id);
