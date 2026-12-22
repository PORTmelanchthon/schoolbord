export type Bordstijl = "wit" | "kleur" | "glas";

export interface Widget {
  id: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  scale: number;
  z: number;
  locked: boolean;
  collapsed: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any;
}

export type ShapeTool = "lijn" | "pijl" | "rechthoek" | "cirkel" | "driehoek" | "kubus" | "balk" | "cilinder" | "piramide" | "kegel" | "bol";
export type DrawTool = "pen" | "marker" | "gum" | ShapeTool;

export interface Stroke {
  tool: DrawTool;
  color: string;
  size: number;
  points: [number, number][];
  /** Maat van het tekenvlak toen de lijn werd gezet; op een ander scherm schaalt hij mee. */
  vlak?: [number, number] | undefined;
}

export interface Tab {
  id: string;
  naam: string;
  widgets: Widget[];
  strokes: Stroke[];
  /** Namenlijst van deze klas (één naam per regel), blijft bewaard als de Namenkiezer wordt gesloten. */
  namen?: string | undefined;
  background?: BackgroundSettings | undefined;
  viewport?: { w: number; h: number } | undefined;
  arranged?: boolean | undefined;
  arrangeVariant?: number | undefined;
  /** Hoeveel plekken de widgets binnen de gekozen indeling zijn doorgeschoven. */
  arrangeDraai?: number | undefined;
}

export interface BackgroundSettings {
  id: string;
  image?: string | undefined;
  fit: "contain" | "cover" | "center";
  dim: number;
  locked: boolean;
  zoom: number;
  x: number;
  y: number;
}

export interface Settings {
  bordstijl: Bordstijl;
  achtergrond: string; // preset id or #hex
  logoZichtbaar: boolean;
  logo: string | null; // data URL
  school?: string | undefined; // schoolpreset-id of "eigen"
  leegBordVerborgen?: boolean;
  menuPlek?: "zwevend" | "links" | "rechts" | "onder"; // waar het menu staat (standaard een zwevende knop)
  themakleur?: string | undefined; // globale huisstijl (#hex), geldt voor alle klassen // melding "Een leeg bord voor …" weggeklikt
}

export interface BoardState {
  version: 1;
  activeTabId: string;
  settings: Settings;
  tabs: Tab[];
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
