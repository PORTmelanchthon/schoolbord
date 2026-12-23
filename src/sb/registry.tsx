import type { FC } from "react";
import {
  Timer as TimerIcon, StickyNote, TrafficCone, Clock, Watch, Dices, Users, Calculator as CalcIcon,
  QrCode, CalendarClock, ClipboardList, Presentation, PlayCircle, Volume2, Gauge, UsersRound, Megaphone, Cake, SpellCheck, Newspaper, ScrollText, Trophy, Globe2, Map, MapPin, Image as ImageIcon, Box, Atom, FlaskConical, Landmark, PersonStanding, GraduationCap, Music, type LucideIcon,
} from "lucide-react";
import type { Widget } from "./types";
import { Timer, TimerSettings, Notities, StoplichtSettings, Klok, KlokSettings, Stopwatch, StopwatchSettings, Tijd, TijdSettings } from "./widgets/basic";
import { QrWidget, Media } from "./widgets/tools";
import { Dobbelstenen, DobbelSettings } from "./widgets/dobbelstenen";
import { Rekenmachine } from "./widgets/rekenmachine";
import { Dagplanning, Krijtbord } from "./widgets/planning";
import { initialLessonRows, nextQuarter } from "./lesson";
import { Geluiden } from "./widgets/sounds";
import { Geluidsmeter } from "./widgets/meter";
import { Groepjesmaker } from "./widgets/groups";
import { Werkhouding, Verjaardag } from "./widgets/fun";
import { Galgje } from "./widgets/galgje";
import { Raadspel, raadspelDefaults } from "./widgets/raadspel";
import { Nieuws } from "./widgets/nieuws";
import { Leerlingen, WerkhoudingStoplicht } from "./widgets/samen";
import { Klasregels } from "./widgets/klasregels";
import { Score } from "./widgets/score";
import { Woordwolk } from "./widgets/woordwolk";
import { Vandaag } from "./widgets/vandaag";
import { Screenshot } from "./widgets/screenshot";
import { Aardrijkskunde } from "./widgets/aardrijkskunde";
import { Kaarten } from "./widgets/kaarten";
import { Natuurkunde, Scheikunde } from "./widgets/natuurkunde";
import { Afdekken } from "./widgets/afdekken";
import { Lichaam, lichaamDefaults } from "./widgets/lichaam";
import { StlViewer, Periodiek, Tijdvakken } from "./widgets/beta";
import { Muziek, muziekDefaults } from "./widgets/muziek";
import { scoreTeams } from "./score";
import { timeLabel, timeMinutes } from "./lesson";

export interface WidgetProps {
  widget: Widget;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any;
  update: (patch: Record<string, unknown>) => void;
}

export const CATEGORIEEN = [
  { id: "tijd", naam: "Tijd", kleur: "#2F6FC4", icoon: Clock },
  { id: "klas", naam: "Klas", kleur: "#D9701A", icoon: Users },
  { id: "games", naam: "Games", kleur: "#D6337C", icoon: Dices },
  { id: "bord", naam: "Bord", kleur: "#7A4FC0", icoon: Presentation },
  { id: "ak", naam: "Vakken", kleur: "#0F8A7E", icoon: GraduationCap },
] as const;
export type Categorie = (typeof CATEGORIEEN)[number]["id"];

export interface WidgetDef {
  type: string;
  categorie: Categorie;
  naam: string;
  icoon: LucideIcon;
  kleur: string; // accentkleur (hex)
  size: { w: number; h: number };
  min: { w: number; h: number };
  component: FC<WidgetProps>;
  settings?: FC<WidgetProps>;
  /** Instellingen staan in het widget zelf (bewerkmodus), te openen via het tandwiel. */
  bewerkbaar?: boolean;
  defaults: () => Record<string, unknown>;
  /** Korte uitleg in het widgetmenu. */
  omschrijving?: string | undefined;
  /** Kortere naam onder het plaatje in het widgetmenu. */
  menuNaam?: string;
  /** Extra zoekwoorden voor het widgetmenu, bijvoorbeeld onderdelen van het widget. */
  zoek?: string;
  /** Niet meer in het menu (samengevoegd), maar bestaande borden blijven werken. */
  verborgen?: boolean;
  /** Zonder venster: geen kaart en geen titelbalk in rust; de balk zweeft boven het widget bij aanwijzen/aantikken.
   *  Docent kan het venster terugzetten via ⋯ (data.kaal = false). */
  zonderVenster?: boolean;
  /** Te weinig ruimte: de inhoud wordt kleiner getoond in plaats van dat je moet scrollen.
   *  Niet voor widgets met kaarten, canvas of eigen sleepgebaren; die rekenen met schermpunten. */
  krimpt?: boolean;
}

const defs: WidgetDef[] = [
  { type: "woordwolk", krimpt: true, categorie: "klas", naam: "Woordwolk", icoon: UsersRound, kleur: "var(--accent)", size: { w: 700, h: 600 }, min: { w: 340, h: 400 }, component: Woordwolk, omschrijving: "Samen woorden insturen via QR of pincode", defaults: () => ({ question: "", limit: 3, filter: true, minutes: 30 }) },
  { type: "afdekken", categorie: "bord", naam: "Afdekken", icoon: Presentation, kleur: "var(--primary)", size: { w: 540, h: 320 }, min: { w: 240, h: 180 }, component: Afdekken, omschrijving: "Antwoord verbergen en weer tonen", defaults: () => ({ shown: false }) },
  {type:"aardrijkskunde",categorie:"ak",naam:"Aardrijkskunde",icoon:Globe2,kleur:"var(--primary)",size:{w:900,h:620},min:{w:288,h:420},component:Aardrijkskunde,defaults:()=>({layers:{stromen:true,gebergten:true,zeeen:true,breedte:true},blind:false})},
  { type: "vandaag", krimpt: true, bewerkbaar: true, categorie: "tijd", naam: "Vandaag", icoon: ClipboardList, kleur: "var(--primary)", size: { w: 620, h: 520 }, min: { w: 340, h: 300 }, component: Vandaag,
    defaults: () => ({ lesdoel: "", programma: "", huiswerk: "" }) },
  { type: "timer", menuNaam: "Timer", zoek: "aftellen countdown wekker alarm", krimpt: true, categorie: "tijd", naam: "Timer & stopwatch", icoon: TimerIcon, kleur: "#F08A24", size: { w: 400, h: 400 }, min: { w: 280, h: 260 }, component: Tijd, settings: TijdSettings,
    defaults: () => ({ remaining: 300000, endAt: null, running: false, laatst: 300000, done: false }) },
  { type: "notities", zoek: "notitie briefje", categorie: "bord", naam: "Tekst", icoon: StickyNote, kleur: "#E5B800", size: { w: 320, h: 260 }, min: { w: 200, h: 160 }, component: Notities,
    defaults: () => ({ text: "", color: "geel", fontSize: 24 }) },
  { type: "stoplicht", zoek: "werkhouding stil stilte fluisteren overleggen", krimpt: true, categorie: "klas", naam: "Stoplicht", icoon: TrafficCone, kleur: "#E5484D", size: { w: 620, h: 440 }, min: { w: 280, h: 300 }, component: WerkhoudingStoplicht, settings: StoplichtSettings,
    defaults: () => ({ active: null, labels: { rood: "Stilwerken", oranje: "Fluisteren", groen: "Vrij overleg" } }) },
  { type: "klok", categorie: "tijd", naam: "Klok", icoon: Clock, kleur: "#00447C", size: { w: 300, h: 300 }, min: { w: 140, h: 140 }, component: Klok, settings: KlokSettings, zonderVenster: true,
    defaults: () => ({ stijl: "school", onder: "geen", seconden: true }) },
  { type: "stopwatch", categorie: "tijd", naam: "Stopwatch", icoon: Watch, kleur: "#0EA5A4", size: { w: 360, h: 320 }, min: { w: 300, h: 200 }, component: Stopwatch, settings: StopwatchSettings, verborgen: true,
    defaults: () => ({ running: false, startAt: 0, elapsed: 0, laps: [], analoog: false }) },
  { type: "dobbelstenen", categorie: "games", naam: "Dobbelstenen", icoon: Dices, kleur: "#7C5CFF", size: { w: 420, h: 360 }, min: { w: 240, h: 220 }, component: Dobbelstenen, settings: DobbelSettings,
    defaults: () => ({ count: 1, mode: "ogen", values: ["6"] }) },
  { type: "namen", zoek: "groepjes leerlingen beurt loting loten", bewerkbaar: true, categorie: "klas", naam: "Namenkiezer", icoon: Users, kleur: "#EE257D", size: { w: 600, h: 480 }, min: { w: 300, h: 300 }, component: Leerlingen,
    defaults: () => ({ names: "", skip: true, drawn: [], current: null }) },
  { type: "calculator", categorie: "bord", naam: "Rekenmachine", icoon: CalcIcon, kleur: "#475569", size: { w: 340, h: 500 }, min: { w: 260, h: 360 }, component: Rekenmachine,
    defaults: () => ({ sci: false, deg: true }) },
  { type: "qr", krimpt: true, categorie: "bord", naam: "QR-code", icoon: QrCode, kleur: "#111827", size: { w: 300, h: 380 }, min: { w: 220, h: 260 }, component: QrWidget,
    defaults: () => ({ url: "" }) },
  { type: "planning", krimpt: true, bewerkbaar: true, categorie: "tijd", naam: "Lesplanning", icoon: CalendarClock, kleur: "#00447C", size: { w: 540, h: 600 }, min: { w: 340, h: 300 }, component: Dagplanning,
    defaults: () => { const startTime = nextQuarter(); return { doel: "", rows: initialLessonRows(startTime), startTime, timingVersion: 2, startedAt: null }; } },
  { type: "krijtbord", categorie: "bord", naam: "Krijtbord", icoon: Presentation, kleur: "#2F6B45", size: { w: 480, h: 340 }, min: { w: 300, h: 220 }, component: Krijtbord,
    defaults: () => ({ bg: "groen", image: null, chalk: true }) },
  { type: "screenshot", zoek: "pdf foto afbeelding schermafbeelding", krimpt: true, categorie: "bord", naam: "Document", icoon: ImageIcon, kleur: "var(--primary)", size: { w: 640, h: 480 }, min: { w: 300, h: 260 }, component: Screenshot,
    defaults: () => ({ has: false }) },
  { type: "media", categorie: "bord", naam: "Media", icoon: PlayCircle, kleur: "#E11D48", size: { w: 420, h: 320 }, min: { w: 300, h: 200 }, component: Media, verborgen: true,
    defaults: () => ({ url: "", loaded: false }) },
  { type: "geluiden", categorie: "klas", naam: "Geluiden", icoon: Volume2, kleur: "#F59E0B", size: { w: 500, h: 440 }, min: { w: 360, h: 340 }, component: Geluiden,
    defaults: () => ({ volume: 0.7 }) },
  { type: "geluidsmeter", categorie: "klas", naam: "Geluidsmeter", icoon: Gauge, kleur: "#22A06B", size: { w: 340, h: 380 }, min: { w: 280, h: 300 }, component: Geluidsmeter,
    defaults: () => ({ grens: 60 }) },
  { type: "groepjes", bewerkbaar: true, categorie: "klas", naam: "Groepjesmaker", icoon: UsersRound, kleur: "#7C5CFF", size: { w: 520, h: 400 }, min: { w: 340, h: 280 }, component: Groepjesmaker, verborgen: true,
    defaults: () => ({ names: "", mode: "grootte", n: 4, groups: [] }) },
  { type: "werkhouding", categorie: "klas", naam: "Werkhouding", icoon: Megaphone, kleur: "#E5484D", size: { w: 380, h: 360 }, min: { w: 280, h: 280 }, component: Werkhouding, verborgen: true,
    defaults: () => ({ stand: "stil" }) },
  { type: "verjaardag", categorie: "klas", naam: "Verjaardag", icoon: Cake, kleur: "var(--accent)", size: { w: 380, h: 420 }, min: { w: 300, h: 340 }, component: Verjaardag,
    defaults: () => ({ naam: "", leeftijd: 13, uit: [] }) },
  { type: "galgje", zoek: "galgje", krimpt: true, categorie: "games", naam: "Raad het woord", icoon: SpellCheck, kleur: "#0EA5A4", size: { w: 560, h: 520 }, min: { w: 380, h: 420 }, component: Galgje,
    defaults: () => ({ woord: "", geraden: [], hint: "" }) },
  { type: "raadspel", categorie: "games", naam: "Waar leggie dan?", icoon: MapPin, kleur: "#16A34A", size: { w: 1100, h: 640 }, min: { w: 360, h: 380 }, component: Raadspel, omschrijving: "Raad de plek op aarde: 360°-foto, tik op de kaart", defaults: raadspelDefaults },
  { type: "nieuws", zoek: "youtube film journaal nos npo schooltv", krimpt: true, categorie: "bord", naam: "Video & nieuws", icoon: Newspaper, kleur: "#E5484D", size: { w: 460, h: 380 }, min: { w: 320, h: 300 }, component: Nieuws,
    defaults: () => ({ embed: null }) },
  { type: "schoolregels", bewerkbaar: true, categorie: "klas", naam: "Klasregels", icoon: ScrollText, kleur: "#00447C", size: { w: 420, h: 480 }, min: { w: 300, h: 280 }, component: Klasregels,
    defaults: () => ({ focus: null }) },
  { type: "score", zoek: "punten teams", categorie: "games", naam: "Scorebord", icoon: Trophy, kleur: "var(--accent)", size: { w: 600, h: 480 }, min: { w: 340, h: 300 }, component: Score,
    defaults: () => ({ teams: scoreTeams() }) },
  { type: "natuurkunde", krimpt: true, categorie: "ak", naam: "Natuurkunde", icoon: FlaskConical, kleur: "#7C3AED", size: { w: 900, h: 620 }, min: { w: 320, h: 360 }, component: Natuurkunde, defaults: () => ({}) },
  { type: "scheikunde", krimpt: true, categorie: "ak", naam: "Scheikunde", icoon: Atom, kleur: "#DB2777", size: { w: 900, h: 620 }, min: { w: 320, h: 360 }, component: Scheikunde, defaults: () => ({}) },
  { type: "lichaam", zoek: "biologie", categorie: "ak", naam: "Menselijk lichaam", icoon: PersonStanding, kleur: "#C0463E", size: { w: 960, h: 640 }, min: { w: 360, h: 380 }, component: Lichaam, omschrijving: "Biologie: 3D-lichaam met organen, botten en spieren", defaults: lichaamDefaults },
  { type: "muziek", categorie: "ak", naam: "Muziek", icoon: Music, kleur: "#C026D3", size: { w: 900, h: 600 }, min: { w: 320, h: 380 }, component: Muziek, omschrijving: "Noten lezen (G- en F-sleutel) en piano", defaults: muziekDefaults },
  { type: "kaarten", categorie: "ak", naam: "Kaarten", icoon: Map, kleur: "#0E7490", size: { w: 720, h: 520 }, min: { w: 360, h: 320 }, component: Kaarten, verborgen: true,
    defaults: () => ({ type: "staatkundig", gebied: "europa", namen: true }) },
  { type: "stl", categorie: "bord", naam: "3D-viewer", icoon: Box, kleur: "#0EA5A4", size: { w: 520, h: 420 }, min: { w: 300, h: 260 }, component: StlViewer, omschrijving: "STL draaien en zoomen", defaults: () => ({ has: false, wire: false }) },
  { type: "periodiek", categorie: "ak", naam: "Periodiek systeem", icoon: Atom, kleur: "#7C5CFF", size: { w: 760, h: 500 }, min: { w: 420, h: 300 }, component: Periodiek, verborgen: true, omschrijving: "Scheikunde: elementen en toetsmodus", defaults: () => ({ sel: null, blind: false, filter: null }) },
  { type: "tijdvakken", categorie: "ak", naam: "10 Tijdvakken", icoon: Landmark, kleur: "#B45309", size: { w: 760, h: 460 }, min: { w: 420, h: 320 }, component: Tijdvakken, verborgen: true, omschrijving: "Geschiedenis: tijdvakken en jaartallen", defaults: () => ({ sel: null, items: [] }) },
];

const OMSCHRIJVING: Record<string, string> = {
  aardrijkskunde: "Wereldkaart, topografie, animaties en EduGIS", vandaag: "Lesstof, lesdoelen en huiswerk", timer: "Aftellen of tijd meten",
  notities: "Tekst met opmaak op het bord", stoplicht: "Stilwerken, fluisteren of overleg", klok: "Klok of digitale tijd, zonder venster", stopwatch: "Tijd meten met rondes",
  dobbelstenen: "Gooien met 1 of meer stenen", namen: "Leerling kiezen of groepjes maken", calculator: "Rekenen op het bord", qr: "Link als QR-code",
  planning: "Activiteiten met eindtijd en afteller", krijtbord: "Vrij schrijven en tekenen", screenshot: "Afbeelding of PDF tonen",
  geluiden: "Klappen, stilte en feestgeluiden", geluidsmeter: "Hoe luid is de klas?", verjaardag: "Feestelijk feliciteren", galgje: "Raad het woord letter voor letter",
  nieuws: "Jeugdjournaal en video's", schoolregels: "Telefoon, oortjes, jas: mag het?", score: "Punten voor teams", kaarten: "Landen en provincies, met quiz", natuurkunde: "Proeven van PhET", scheikunde: "Atomen, reacties en stoffen",
};
for (const d of defs) d.omschrijving ??= OMSCHRIJVING[d.type];

export const REGISTRY: Record<string, WidgetDef> = Object.fromEntries(defs.map((d) => [d.type, d]));
export const WIDGET_LIST = defs;
