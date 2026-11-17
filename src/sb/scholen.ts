/** Browser-safe schoolpresets: logo + bijpassende bovenbalkkleur. */
import melanchthon from "@/assets/logo-melanchthon-v2.png.asset.json";
import schiebroek from "@/assets/logo-schiebroek-v2.png.asset.json";
import bergschenhoek from "@/assets/logo-bergschenhoek-v2.png.asset.json";
import port from "@/assets/logo-port-wit.png.asset.json";

export const SCHOLEN = [
  { id: "melanchthon", naam: "Melanchthon", logo: melanchthon.url, balk: "#1F4673", bg: "donkerblauw" },
  { id: "schiebroek", naam: "Mavo Schiebroek", logo: schiebroek.url, balk: "#61256B", bg: "whiteboard" },
  { id: "bergschenhoek", naam: "Bergschenhoek", logo: bergschenhoek.url, balk: "#E6A72F", bg: "whiteboard" },
  { id: "port", naam: "PORT", logo: port.url, balk: "#E69735", bg: "whiteboard" },
] as const;
export const DEFAULT_SCHOOL = "melanchthon";
export const findSchool = (id: string | null | undefined) => SCHOLEN.find((s) => s.id === id);
