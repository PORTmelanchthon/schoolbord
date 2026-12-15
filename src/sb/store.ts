import { uiZoom, viewW, viewH } from "./uiscale";
import { create } from "zustand";
import type { BackgroundSettings, BoardState, Settings, Stroke, Tab, Widget } from "./types";
import { DOCK_RESERVE, HEADER_H, MOBILE_BP, SAFE_BOTTOM, SIDE_W, arrange, clampWidget, findFreeSpot } from "./geometry";

import { DEFAULT_BACKGROUND, validateBackground } from "./background";
import { findSchool } from "./scholen";

export const STORAGE_KEY = "schoolbord:v1";
export const MAX_TABS = 10;

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function newTab(naam: string): Tab {
  return { id: uid(), naam, widgets: [], strokes: [] };
}

export function defaultState(): BoardState {
  const t = newTab("Klas 1");
  return {
    version: 1,
    activeTabId: t.id,
    settings: { bordstijl: "wit", achtergrond: "fris", logoZichtbaar: true, logo: null, leegBordVerborgen: false },
    tabs: [t],
  };
}

const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);

export function validateWidget(w: unknown): Widget | null {
  if (!w || typeof w !== "object") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const o = w as any;
  if (typeof o.type !== "string") return null;
  return {
    id: typeof o.id === "string" ? o.id : uid(),
    type: o.type,
    x: num(o.x, 40),
    y: num(o.y, 40),
    // Oude borden met transform-schaal: schaal omzetten naar echte breedte/hoogte
    w: Math.max(80, num(o.w, 320) * Math.min(2, Math.max(0.3, num(o.scale, 1)))),
    h: Math.max(60, num(o.h, 240) * Math.min(2, Math.max(0.3, num(o.scale, 1)))),
    scale: 1,
    z: num(o.z, 1),
    locked: !!o.locked,
    collapsed: !!o.collapsed,
    data: o.data && typeof o.data === "object" ? o.data : {},
  };
}

export function validateTab(t: unknown): Tab | null {
  if (!t || typeof t !== "object") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const o = t as any;
  if (typeof o.naam !== "string" || !Array.isArray(o.widgets)) return null;
  const strokes = Array.isArray(o.strokes)
    ? (o.strokes as Stroke[]).filter((s) => s && Array.isArray(s.points))
    : [];
  return {
    id: typeof o.id === "string" ? o.id : uid(),
    naam: o.naam.slice(0, 40) || "Klas",
    widgets: o.widgets.map(validateWidget).filter((w: Widget | null): w is Widget => !!w),
    strokes,
    background: validateBackground(o.background),
    arranged: o.arranged === true,
    arrangeVariant: typeof o.arrangeVariant === "number" && o.arrangeVariant >= 0 && o.arrangeVariant < 3 ? Math.floor(o.arrangeVariant) : 0,
    viewport: o.viewport && typeof o.viewport.w === "number" && typeof o.viewport.h === "number" && o.viewport.w > 0 && o.viewport.h > 0 ? { w: o.viewport.w, h: o.viewport.h } : undefined,
  };
}

export function validateState(x: unknown): BoardState | null {
  if (!x || typeof x !== "object") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const o = x as any;
  if (o.version !== 1 || !Array.isArray(o.tabs)) return null;
  const tabs = o.tabs.map(validateTab).filter((t: Tab | null): t is Tab => !!t).slice(0, MAX_TABS);
  if (!tabs.length) return null;
  const s = (o.settings ?? {}) as Partial<Settings>;
  const base = defaultState().settings;
  return {
    version: 1,
    activeTabId: tabs.some((t: Tab) => t.id === o.activeTabId) ? (o.activeTabId as string) : tabs[0]!.id,
    settings: {
      bordstijl: s.bordstijl === "kleur" || s.bordstijl === "glas" ? s.bordstijl : "wit",
      achtergrond: typeof s.achtergrond === "string" ? s.achtergrond : base.achtergrond,
      logoZichtbaar: s.logoZichtbaar !== false,
      logo: typeof s.logo === "string" ? s.logo : null,
      school: typeof s.school === "string" ? s.school : undefined,
      leegBordVerborgen: s.leegBordVerborgen === true,
      menuPlek: s.menuPlek === "links" || s.menuPlek === "rechts" || s.menuPlek === "onder" ? s.menuPlek : "zwevend",
      // Oude Bergschenhoek-kleur (#B9442A) klopte niet met de huisstijl; vervangen door officieel oranje #D14600.
      themakleur: typeof s.themakleur === "string" && /^#[0-9a-f]{6}$/i.test(s.themakleur) ? (s.themakleur.toUpperCase() === "#B9442A" ? "#D14600" : s.themakleur) : undefined,
    },
    tabs,
  };
}

export function loadState(): BoardState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return validateState(JSON.parse(raw)) ?? defaultState();
  } catch {
    return defaultState();
  }
}

export function nextTabName(tabs: Tab[]) {
  let n = tabs.length + 1;
  while (tabs.some((t) => t.naam === `Klas ${n}`)) n++;
  return `Klas ${n}`;
}

/** Ruimte die de onderbalk onderaan inneemt (gemeten, zonder de tekenknoppen), minimaal DOCK_RESERVE. */
export function dockReserve() {
  const dock = typeof document !== "undefined" ? document.querySelector<HTMLElement>(".sb-dock") : null;
  if (!dock) return DOCK_RESERVE;
  const k = uiZoom(), r = dock.getBoundingClientRect(), h = viewH();
  const extra = document.getElementById("sb-draw-tools")?.getBoundingClientRect().height ?? 0;
  const top = (r.top + extra) / k;
  // alleen als de balk in de onderste helft staat; elders verplaatst telt hij niet als verboden zone onderaan
  if (top < h * 0.55) return DOCK_RESERVE;
  return Math.max(DOCK_RESERVE, Math.ceil(h - top + 8));
}

/** Leeg bord, of een bord dat de leraar heeft laten rangschikken (en niet daarna zelf heeft verschoven). */
const t0 = (t: Tab) => t.widgets.length === 0 || t.arranged === true;

/** Menubalk aan de zijkant (niet op mobiel en niet als hij is ingeklapt). */
export function dockOpzij(): "links" | "rechts" | null {
  if (typeof window === "undefined" || viewW() < MOBILE_BP) return null;
  const s = useBoard.getState();
  if (s.dockCollapsed) return null;
  const plek = s.settings.menuPlek ?? "zwevend";
  return plek === "links" || plek === "rechts" ? plek : null;
}

/** Zwevende menuknop: geen balk, het bord krijgt het hele scherm. */
export function zwevend() {
  if (typeof window === "undefined" || viewW() < MOBILE_BP) return false;
  return (useBoard.getState().settings.menuPlek ?? "zwevend") === "zwevend";
}

/** Strook onderaan die vrij blijft als de zwevende balk tegen de onderrand staat (balk 58 px + marges). */
export const BALK_STROOK = 70;
export const BALK_KEY = "schoolbord:menubalk2";
function balkRandStart(): "links" | "rechts" | "onder" | null {
  if (typeof localStorage === "undefined") return "onder";
  try { const p = JSON.parse(localStorage.getItem(BALK_KEY) ?? ""); return ["links", "rechts", "onder"].includes(p?.rand) ? p.rand : p ? null : "onder"; } catch { return "onder"; }
}
/** Kant waar het bord ruimte vrijhoudt voor de menubalk (vaste balk opzij of zwevende balk tegen een rand). */
export function balkKant(): "links" | "rechts" | "onder" | null {
  const opzij = dockOpzij();
  if (opzij) return opzij;
  return zwevend() ? useBoard.getState().balkRand : null;
}

/** Hoogte onder de kopregel. Liefst gemeten aan het bord zelf: op iPad/iPhone wijkt innerHeight af van wat je ziet. */
function bordHoogte() {
  const bord = typeof document !== "undefined" ? document.querySelector<HTMLElement>(".sb-board") : null;
  const h = bord ? bord.getBoundingClientRect().height / uiZoom() : 0;
  return h > 100 ? h : viewH() - HEADER_H;
}

export function boardSize() {
  if (typeof window === "undefined") return { w: 1280, h: 700, mobile: false };
  const opzij = dockOpzij(), zw = zwevend(), kant = balkKant();
  return {
    w: viewW() - (kant === "links" || kant === "rechts" ? SIDE_W : 0),
    h: bordHoogte() - (opzij ? 0 : zw ? (kant === "onder" ? BALK_STROOK : 0) : dockReserve()) - SAFE_BOTTOM - (opzij || zw ? 6 : 0),
    mobile: viewW() < MOBILE_BP,
  };
}

interface UI {
  hydrated: boolean;
  drawing: boolean;
  dockCollapsed: boolean;
  /** Rand waar de zwevende menubalk tegenaan staat; daar houdt het bord een smalle strook vrij. */
  balkRand: "links" | "rechts" | "onder" | null;
  arranging: boolean;
}

interface Actions {
  hydrate: (s: BoardState) => void;
  setUI: (p: Partial<UI>) => void;
  setSettings: (p: Partial<Settings>) => void;
  setSchool: (id: string) => void;
  setBackground: (p: Partial<BackgroundSettings>) => void;
  backgroundToAll: () => void;
  setActiveTab: (id: string) => void;
  addTab: () => void;
  renameTab: (id: string, naam: string) => void;
  duplicateTab: (id: string) => void;
  closeTab: (id: string) => void;
  importTab: (t: Tab) => void;
  resetBoards: () => void;
  importBackup: (state: BoardState) => void;
  addWidget: (type: string, size: { w: number; h: number }, data: unknown) => void;
  updateWidget: (id: string, patch: Partial<Widget>) => void;
  updateGeometry: (widgets: Widget[]) => void;
  updateData: (id: string, patch: Record<string, unknown>) => void;
  removeWidget: (id: string) => void;
  restoreWidget: (w: Widget) => void;
  bringToFront: (id: string) => void;
  clampAll: () => void;
  arrangeAll: () => void;
  setStrokes: (strokes: Stroke[]) => void;
}

export type Store = BoardState & UI & Actions;

const mapActive = (s: BoardState, fn: (t: Tab) => Tab): Partial<BoardState> => ({
  tabs: s.tabs.map((t) => (t.id === s.activeTabId ? fn(t) : t)),
});

const mapWidget = (s: BoardState, id: string, fn: (w: Widget) => Widget) =>
  mapActive(s, (t) => ({ ...t, widgets: t.widgets.map((w) => (w.id === id ? fn(w) : w)) }));

export const useBoard = create<Store>((set, get) => ({
  ...defaultState(),
  hydrated: false,
  drawing: false,
  dockCollapsed: false,
  balkRand: balkRandStart(),
  arranging: false,

  hydrate: (s) => set({ ...s, hydrated: true }),
  setUI: (p) => set(p),
  setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
  setSchool: (id) => set((s) => {
    const school = findSchool(id);
    const bg = school?.bg ?? "fris";
    const isStandaard = (b?: BackgroundSettings) => !b || b.id === "fris" || b.id === "donkerblauw" || b.id === "whiteboard";
    return {
      // Schoolkeuze = huisstijl: logo, achtergrond én themakleur van die school.
      settings: { ...s.settings, school: id, achtergrond: bg, logoZichtbaar: true, ...(school ? { themakleur: school.thema } : {}) },
      tabs: s.tabs.map((t) => (isStandaard(t.background) ? { ...t, background: undefined } : t)),
    };
  }),
  setBackground: (p) => set(s => mapActive(s,t => ({...t,background: validateBackground({...DEFAULT_BACKGROUND,id:s.settings.achtergrond,...t.background,...p})}))),
  backgroundToAll: () => set(s => { const bg = s.tabs.find(t => t.id === s.activeTabId)?.background; return bg ? { tabs: s.tabs.map(t => ({ ...t, background: { ...bg } })) } : {}; }),
  setActiveTab: (id) => { set({ activeTabId: id }); get().clampAll(); },
  addTab: () =>
    set((s) => {
      if (s.tabs.length >= MAX_TABS) return {};
      const bg = s.tabs.find((x) => x.id === s.activeTabId)?.background;
      const t = { ...newTab(nextTabName(s.tabs)), ...(bg ? { background: { ...bg } } : {}) };
      return { tabs: [...s.tabs, t], activeTabId: t.id };
    }),
  renameTab: (id, naam) =>
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? { ...t, naam: naam.trim().slice(0, 40) || t.naam } : t)),
    })),
  duplicateTab: (id) =>
    set((s) => {
      if (s.tabs.length >= MAX_TABS) return {};
      const src = s.tabs.find((t) => t.id === id);
      if (!src) return {};
      const copy: Tab = JSON.parse(JSON.stringify(src));
      copy.id = uid();
      copy.naam = `${src.naam} (kopie)`.slice(0, 40);
      copy.widgets.forEach((w) => (w.id = uid()));
      const idx = s.tabs.indexOf(src);
      const tabs = [...s.tabs];
      tabs.splice(idx + 1, 0, copy);
      return { tabs, activeTabId: copy.id };
    }),
  closeTab: (id) =>
    set((s) => {
      if (!s.tabs.some(t => t.id === id)) return {};
      if (s.tabs.length <= 1) {
        const tab = newTab("Klas 1");
        return { tabs: [tab], activeTabId: tab.id, drawing: false };
      }
      const idx = s.tabs.findIndex((t) => t.id === id);
      const tabs = s.tabs.filter((t) => t.id !== id);
      const activeTabId =
        s.activeTabId === id ? tabs[Math.max(0, idx - 1)]!.id : s.activeTabId;
      return { tabs, activeTabId };
    }),
  resetBoards: () => { const d = defaultState(); set({ tabs: d.tabs, activeTabId: d.activeTabId, settings: d.settings, drawing: false }); },
  importBackup: (state) => { const valid = validateState(state); if (valid) { set({ ...valid, drawing: false }); get().clampAll(); } },
  importTab: (t) =>
    set((s) => {
      if (s.tabs.length >= MAX_TABS) return {};
      const tab = { ...t, id: uid(), widgets: t.widgets.map((w) => ({ ...w, id: uid() })) };
      return { tabs: [...s.tabs, tab], activeTabId: tab.id };
    }),
  addWidget: (type, size, data) =>
    set((s) => {
      const tab = s.tabs.find((t) => t.id === s.activeTabId);
      if (!tab) return {};
      const b = boardSize();
      const z = Math.max(0, ...tab.widgets.map((w) => w.z)) + 1;
      const w = Math.min(size.w, Math.max(1, b.w - 32));
      const h = Math.min(size.h, Math.max(1, b.h - 32));
      const spot = findFreeSpot(tab.widgets, w, h, b.w, b.h);
      const widget: Widget = clampWidget(
        {
          id: uid(),
          type,
          ...spot,
          w,
          h,
          scale: 1,
          z,
          locked: false,
          collapsed: false,
          data,
        },
        b.w,
        b.h,
        b.mobile,
      );
      const all = [...tab.widgets,widget];
      const collision = tab.widgets.some(o => o.x < widget.x + widget.w && o.x + o.w * o.scale > widget.x && o.y < widget.y + widget.h && o.y + o.h * o.scale > widget.y);
      // Leeg bord of al gerangschikt: alles opnieuw verdelen, zodat ook één widget het hele bord benut.
      const verdeel = collision || t0(tab);
      return mapActive(s, (t) => ({ ...t, viewport:{w:b.w,h:b.h}, arranged: verdeel || t.arranged, widgets: verdeel ? arrange(all,b.w,b.h,b.mobile,t.arrangeVariant ?? 0) : all }));
    }),
  // Zelf verschuiven of schalen = eigen indeling: bij een andere schermmaat schaalt die naar verhouding mee
  // in plaats van opnieuw gerangschikt te worden.
  updateWidget: (id, patch) => set((s) => {const b=boardSize();const eigen=["x","y","w","h"].some(k=>k in patch);return mapActive(s,t=>({...t,viewport:{w:b.w,h:b.h},arranged:eigen?false:t.arranged,widgets:t.widgets.map(w=>w.id===id?{...w,...patch}:w)}));}),
  updateGeometry: (widgets) => set(s => {
    const b = boardSize();
    const rects = new Map(widgets.map(w => [w.id, w]));
    return mapActive(s, t => ({ ...t, arranged: false, viewport: { w: b.w, h: b.h }, widgets: t.widgets.map(w => {
      const r = rects.get(w.id);
      return r ? { ...w, x: r.x, y: r.y, w: r.w, h: r.h, scale: 1 } : w;
    }) }));
  }),
  updateData: (id, patch) =>
    set((s) => mapWidget(s, id, (w) => ({ ...w, data: { ...w.data, ...patch } }))),
  restoreWidget: (w) =>
    set((s) => mapActive(s, (t) => ({ ...t, widgets: t.widgets.some((x) => x.id === w.id) ? t.widgets : [...t.widgets, w] }))),
  removeWidget: (id) =>
    set((s) => mapActive(s, (t) => {
      const rest = t.widgets.filter((w) => w.id !== id);
      if (!t.arranged || !rest.length) return { ...t, widgets: rest };
      // gerangschikt bord: de overgebleven widgets nemen de vrijgekomen ruimte over
      const b = boardSize();
      return { ...t, viewport: { w: b.w, h: b.h }, widgets: arrange(rest, b.w, b.h, b.mobile, t.arrangeVariant ?? 0) };
    })),
  bringToFront: (id) =>
    set((s) => {
      const tab = s.tabs.find((t) => t.id === s.activeTabId)!;
      const max = Math.max(0, ...tab.widgets.map((w) => w.z));
      const cur = tab.widgets.find((w) => w.id === id);
      if (!cur || cur.z === max) return {};
      return mapWidget(s, id, (w) => ({ ...w, z: max + 1 }));
    }),
  clampAll: () => set(s => {
    const b=boardSize();
    return {tabs:s.tabs.map(t=>{
      if(t.id!==s.activeTabId)return t;
      const old=t.viewport;
      let widgets=t.widgets.map(w=>old?{...w,x:w.x*b.w/old.w,y:w.y*b.h/old.h,w:w.w*b.w/old.w,h:w.h*b.h/old.h}:w);
      if(b.mobile || t.arranged) widgets=arrange(widgets,b.w,b.h,b.mobile,t.arrangeVariant ?? 0);
      // Het bord scrolt nooit: elk widget past binnen breedte én hoogte van het bord.
      else widgets=widgets.map(w=>{const min={w:220,h:180};return clampWidget({...w,scale:1,w:Math.min(b.w-8,Math.max(min.w,w.w*w.scale)),h:w.collapsed?w.h:Math.min(b.h-8,Math.max(min.h,w.h*w.scale))},b.w,b.h,false);});
      return {...t,viewport:{w:b.w,h:b.h},widgets};
    })};
  }),
  arrangeAll: () => {
    const b = boardSize();
    set((s) => ({ ...mapActive(s, (t) => { const v = t.arranged ? ((t.arrangeVariant ?? 0) + 1) % 3 : 0; return { ...t, arranged:true, arrangeVariant: v, viewport:{w:b.w,h:b.h}, widgets: arrange(t.widgets, b.w, b.h, b.mobile, v) }; }), arranging: true }));
    setTimeout(() => get().setUI({ arranging: false }), 260);
  },
  setStrokes: (strokes) => set((s) => mapActive(s, (t) => ({ ...t, strokes }))),
}));

export const useActiveTab = () =>
  useBoard((s) => s.tabs.find((t) => t.id === s.activeTabId) ?? s.tabs[0]!);

let saveTimer: ReturnType<typeof setTimeout> | undefined;
useBoard.subscribe((s, prev) => {
  if (!s.hydrated) return;
  if (s.tabs === prev.tabs && s.settings === prev.settings && s.activeTabId === prev.activeTabId) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      const data: BoardState = { version: 1, activeTabId: s.activeTabId, settings: s.settings, tabs: s.tabs };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      import("sonner").then(({ toast }) => toast.error("Opslag vol, verwijder een achtergrond of afbeelding.", { id: "opslag-vol" }));
    }
  }, 300);
});
