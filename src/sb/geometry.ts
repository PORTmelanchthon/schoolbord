import type { Rect, Widget } from "./types";

export const HEADER_H = 64;
export const DOCK_RESERVE = 88;
/** Breedte die de menubalk aan de zijkant inneemt (balk 84 px + marge). */
export const SIDE_W = 96;
/** Extra marge onder het dock (badge / safe-area). */
export const SAFE_BOTTOM = 4;
export const TITLE_H = 44;
export const GAP = 16;
export const MOBILE_BP = 768;
/** Smallere tussenruimte bij Rangschikken. */
export const ARRANGE_GAP = 10;

export function visualSize(w: Widget) {
  return { w: w.w * w.scale, h: (w.collapsed ? TITLE_H : w.h) * w.scale };
}

export function rectOf(w: Widget): Rect {
  const s = visualSize(w);
  return { x: w.x, y: w.y, w: s.w, h: s.h };
}

export function intersects(a: Rect, b: Rect, pad = 0) {
  return (
    a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y
  );
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));

export function clampWidget(w: Widget, bw: number, bh: number, mobile = false): Widget {
  const s = visualSize(w);
  // dezelfde marge als Rangschikken, zodat een gesleept widget niet strak tegen de rand plakt
  const mx = Math.min(ARRANGE_GAP, Math.max(0, (bw - s.w) / 2)), my = Math.min(ARRANGE_GAP, Math.max(0, (bh - s.h) / 2));
  const x = clamp(w.x, mx, bw - s.w - mx);
  const y = mobile ? Math.max(0, w.y) : clamp(w.y, my, bh - s.h - my);
  return x === w.x && y === w.y ? w : { ...w, x, y };
}

/** Rangschikken: vergrendelde widgets blijven staan, de rest wordt rij voor rij geplaatst. */
export function arrange(widgets: Widget[], bw: number, bh: number, mobile: boolean, variant = 0, draai = 0): Widget[] {
  const locked = widgets.filter((w) => w.locked);
  const free = widgets.filter((w) => !w.locked);
  const lockedRects = locked.map(rectOf);

  if (mobile) {
    let y = GAP;
    const placed = new Map<string, Widget>();
    for (const w of free) {
      const nw = Math.max(120, bw - GAP * 2);
      const item: Widget = { ...w, x: GAP, w: nw, h: Math.max(420,w.h), scale: 1 };
      const h = visualSize(item).h;
      let guard = 0;
      let hit = lockedRects.find((o) => intersects({ x: GAP, y, w: nw, h }, o, GAP));
      while (hit && guard++ < 200) {
        y = hit.y + hit.h + GAP;
        hit = lockedRects.find((o) => intersects({ x: GAP, y, w: nw, h }, o, GAP));
      }
      placed.set(w.id, { ...item, y });
      y += h + GAP;
    }
    return widgets.map((w) => placed.get(w.id) ?? w);
  }

  // Alle vrije widgets krijgen een gelijkwaardig deel, ook het gecombineerde stoplicht.
  if (!locked.length && free.length > 0) {
    const tiles = tegelsVoor(free, bw, bh, variant, draai);
    const placed = new Map(free.map((w, i) => {
      const r = tiles[i] ?? rectOf(w);
      return [w.id, { ...w, x: r.x, y: r.y, w: r.w, h: r.h, scale: 1, collapsed: false }] as const;
    }));
    return widgets.map((w) => placed.get(w.id) ?? w);
  }

  // Slim rondom vergrendelde widgets: grootste vrije strook naast/onder/boven het slot.
  if (free.length) {
    const L = Math.min(...lockedRects.map((r) => r.x)), R = Math.max(...lockedRects.map((r) => r.x + r.w));
    const T = Math.min(...lockedRects.map((r) => r.y)), B = Math.max(...lockedRects.map((r) => r.y + r.h));
    const rects = rondomSlot(free, { L, R, T, B }, bw, bh, variant, draai);
    if (rects) {
      const placed = new Map(free.map((w, i) => {
        const r = rects[i]!;
        return [w.id, { ...w, x: r.x, y: r.y, w: r.w, h: r.h, scale: 1, collapsed: false }] as const;
      }));
      return widgets.map((w) => placed.get(w.id) ?? w);
    }
  }

  const order = [...free].sort((a, b) => visualSize(b).h - visualSize(a).h);
  let result: Map<string, Widget> | null = null;
  for (let s = 1; s >= 0.6 - 1e-9; s = Math.round((s - 0.1) * 10) / 10) {
    result = tryPlace(order, s, bw, bh, lockedRects, s <= 0.6 + 1e-9);
    if (result) break;
  }
  return widgets.map((w) => result?.get(w.id) ?? w);
}

function tryPlace(
  order: Widget[],
  s: number,
  bw: number,
  bh: number,
  lockedRects: Rect[],
  force: boolean,
): Map<string, Widget> | null {
  const obst = [...lockedRects];
  const placed: Widget[] = [];
  let x = GAP;
  let y = GAP;
  let rowH = 0;
  for (const w of order) {
    const scale = Math.max(0.3, w.scale * s);
    const item: Widget = { ...w, scale };
    const { w: iw, h: ih } = visualSize(item);
    let guard = 0;
    while (guard++ < 2000) {
      if (x + iw > bw - GAP && x > GAP) {
        x = GAP;
        y += (rowH || 8) + GAP;
        rowH = 0;
      }
      const hit = obst.find((o) => intersects({ x, y, w: iw, h: ih }, o, GAP - 0.01));
      if (!hit) break;
      x = hit.x + hit.w + GAP;
      if (x + iw > bw - GAP) {
        x = GAP;
        y += Math.max(8, rowH) + (rowH ? GAP : 0);
        rowH = 0;
      }
    }
    if (y + ih > bh - GAP && !force) return null;
    const p = { ...item, x, y };
    placed.push(p);
    obst.push(rectOf(p));
    x += iw + GAP;
    rowH = Math.max(rowH, ih);
  }
  // Centreren als dat niet botst met vergrendelde widgets
  if (placed.length) {
    const rects = placed.map(rectOf);
    const minX = Math.min(...rects.map((r) => r.x));
    const maxX = Math.max(...rects.map((r) => r.x + r.w));
    const minY = Math.min(...rects.map((r) => r.y));
    const maxY = Math.max(...rects.map((r) => r.y + r.h));
    const dx = Math.max(0, (bw - (maxX - minX)) / 2 - minX);
    const dy = Math.max(0, (bh - (maxY - minY)) / 2 - minY);
    const shifted = rects.map((r) => ({ ...r, x: r.x + dx, y: r.y + dy }));
    const ok = shifted.every((r) => lockedRects.every((o) => !intersects(r, o, GAP - 0.01)));
    if (ok) placed.forEach((p) => ((p.x += dx), (p.y += dy)));
  }
  return new Map(placed.map((p) => [p.id, p]));
}

/** Verdeelt het hele bord in tegels, met dezelfde tussenruimte langs de randen. */
export function tileRects(n: number, bw: number, bh: number): Rect[] {
  if (n <= 0) return [];
  let cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : Math.min(n, Math.ceil(Math.sqrt(n * bw / bh)));
  // Nooit smaller dan 280 px: dan liever minder kolommen (tablet max 2-3).
  cols = Math.max(1, Math.min(cols, Math.floor((bw - GAP) / (280 + GAP))));
  const rows = Math.ceil(n / cols);
  const ch = Math.max(420,(bh - GAP * (rows + 1)) / rows);
  const cw = (bw - GAP * (cols + 1)) / cols;
  const out: Rect[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    const inRow = r === rows - 1 ? n - r * cols : cols;
    // Losse widgets in de laatste rij: zelfde breedte als erboven, rij gecentreerd.
    const w = rows > 1 ? cw : (bw - GAP * (inRow + 1)) / inRow;
    const offset = (bw - (inRow * w + (inRow - 1) * GAP)) / 2;
    const c = i - r * cols;
    out.push({ x: Math.floor(offset + c * (w + GAP)), y: GAP + r * (ch + GAP), w: Math.floor(w), h: Math.floor(ch) });
  }
  return out;
}

/** Exacte eerste vrije positie: obstakelranden zijn de enige relevante omslagpunten. */
export function findFreeSpot(widgets: Widget[], width: number, height: number, bw: number, bh: number) {
  const rects = widgets.map(rectOf);
  const xs = [...new Set([GAP, ...rects.map((r) => r.x + r.w + GAP)])].sort((a, b) => a - b);
  const ys = [...new Set([GAP, ...rects.map((r) => r.y + r.h + GAP)])].sort((a, b) => a - b);
  for (const y of ys) for (const x of xs) {
    const candidate = { x, y, w: width, h: height };
    if (x + width <= bw - GAP && y + height <= bh - GAP && rects.every((r) => !intersects(candidate, r, GAP))) return { x, y };
  }
  const last = widgets.at(-1);
  return { x: clamp((last?.x ?? 0) + 40, 0, bw - width), y: clamp((last?.y ?? 0) + 40, 0, bh - height) };
}

/** Plek voor een nieuw widget naast een eigen indeling: liefst op ware grootte, anders kleiner (tot het minimum), anders bovenop. */
export function zoekPlek(widgets: Widget[], size: { w: number; h: number }, min: { w: number; h: number }, bw: number, bh: number): Rect {
  const rects = widgets.map(rectOf);
  for (let f = 1; f > 0.3; f -= 0.1) {
    const w = Math.round(Math.min(size.w, Math.max(min.w, size.w * f))), h = Math.round(Math.min(size.h, Math.max(min.h, size.h * f)));
    const plek = { ...findFreeSpot(widgets, w, h, bw, bh), w, h };
    if (rects.every((r) => !intersects(plek, r))) return plek;
  }
  return { ...findFreeSpot(widgets, size.w, size.h, bw, bh), w: size.w, h: size.h };
}

/** Inhoud krijgt voorrang op compacte hulpmiddelen. */
export const GROTE_WIDGETS = new Set(["woordwolk", "vandaag", "planning", "screenshot", "nieuws", "aardrijkskunde", "natuurkunde", "scheikunde", "kaarten", "krijtbord", "notities", "galgje", "stl", "media", "periodiek", "tijdvakken"]);

/** Rasterindeling die altijd binnen één bord past (geen scrollen). */
function fitGrid(n: number, x0: number, bw: number, bh: number, cols: number): Rect[] {
  const rows = Math.ceil(n / cols);
  const ch = Math.max(200, (bh - ARRANGE_GAP * (rows + 1)) / rows);
  // Een onvolle laatste rij vult de hele breedte: geen lege gaten.
  return Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / cols), c = i % cols;
    const inRow = r === rows - 1 ? n - r * cols : cols;
    const cw = (bw - ARRANGE_GAP * (inRow + 1)) / inRow;
    return { x: Math.floor(x0 + ARRANGE_GAP + c * (cw + ARRANGE_GAP)), y: Math.floor(ARRANGE_GAP + r * (ch + ARRANGE_GAP)), w: Math.floor(cw), h: Math.floor(ch) };
  });
}

/** De indelingen waaruit de docent kiest; het nummer (plek in de lijst) wordt bij de klas bewaard. */
export const INDELINGEN = ["Automatisch", "Gespiegeld", "Even groot", "Naast elkaar", "Onder elkaar", "Groot links", "Groot boven"] as const;

/** Tegels in de volgorde van `free`. `draai` schuift de widgets een aantal plekken door binnen dezelfde indeling. */
function tegelsVoor(free: Widget[], bw: number, bh: number, variant: number, draai: number): Rect[] {
  const n = free.length;
  let volgorde = free.map((_, i) => i);
  // Eén groot vak: dat is eerst voor een inhoudswidget, en na wisselen voor het volgende.
  const eerste = variant >= 5 ? Math.max(0, free.findIndex((w) => GROTE_WIDGETS.has(w.type))) : 0;
  volgorde = volgorde.map((_, i) => (i + eerste + draai) % n);
  const tiles = smartRects(volgorde.map((i) => free[i]!.type), bw, bh, variant);
  const uit: Rect[] = new Array(n);
  volgorde.forEach((i, plek) => { uit[i] = tiles[plek]!; });
  return uit;
}

/** Vrije widgets rond de vergrendelde: naast het slot (kolommen), erboven en eronder (rijen), of alles in het grootste vrije vak. */
function rondomSlot(free: Widget[], { L, R, T, B }: Record<"L" | "R" | "T" | "B", number>, bw: number, bh: number, variant: number, draai: number): Rect[] | null {
  const n = free.length;
  const past = (z: Rect) => z.w >= 300 && z.h >= 200;
  const links = { x: 0, y: 0, w: L, h: bh }, rechts = { x: R, y: 0, w: bw - R, h: bh };
  const boven = { x: 0, y: 0, w: bw, h: T }, onder = { x: 0, y: B, w: bw, h: bh - B };
  // Vult de zones om beurten, steeds waar per widget de meeste ruimte over is.
  const verdeel = (zones: Rect[]): Rect[] | null => {
    const vakken = zones.filter(past).map((z) => ({ z, n: 0 }));
    if (!vakken.length) return null;
    for (let i = 0; i < n; i++) vakken.reduce((a, c) => (c.z.w * c.z.h / (c.n + 1) > a.z.w * a.z.h / (a.n + 1) ? c : a)).n++;
    const uit = vakken.flatMap(({ z, n: k }) => (k ? smartRects(Array.from({ length: k }, () => ""), z.w, z.h).map((r) => ({ ...r, x: r.x + z.x, y: r.y + z.y })) : []));
    if (uit.some((r) => r.y + r.h > bh)) return null;
    return free.map((_, i) => uit[(i + draai) % n]!);
  };
  const kolommen = () => verdeel([links, rechts, { x: L, y: 0, w: R - L, h: T }, { x: L, y: B, w: R - L, h: bh - B }]);
  const rijen = () => verdeel([boven, onder, { x: 0, y: T, w: L, h: B - T }, { x: R, y: T, w: bw - R, h: B - T }]);
  const grootsteVak = () => {
    const z = [rechts, links, onder, boven].filter(past).sort((a, b) => b.w * b.h - a.w * a.h)[0];
    return z ? tegelsVoor(free, z.w, z.h, variant, draai).map((r) => ({ ...r, x: r.x + z.x, y: r.y + z.y })) : null;
  };
  if (variant === 3) return kolommen() ?? grootsteVak();
  if (variant === 4) return rijen() ?? grootsteVak();
  // Automatisch: de verdeling waarin het kleinste widget de meeste ruimte krijgt.
  const kleinste = (rs: Rect[]) => Math.min(...rs.map((r) => Math.min(r.w, r.h * 1.5) * r.h));
  const auto = [grootsteVak(), kolommen(), rijen()].filter((r) => r !== null).sort((a, b) => kleinste(b) - kleinste(a))[0] ?? null;
  if (variant === 0) return auto;
  // De andere vormen alleen als het grootste vrije vak ruim genoeg is; anders wordt alles in een strook gepropt.
  const vak = grootsteVak();
  return vak && auto && kleinste(vak) >= 0.6 * kleinste(auto) ? vak : auto;
}

/** Herkent twee gelijke indelingen, ongeacht welk widget waar staat (`vorm`) of juist wel (`plekken`). */
const sleutel = (w: Widget) => [w.x, w.y, w.w, w.h].map((v) => Math.round(v / 6)).join(",");
const vorm = (ws: Widget[]) => ws.map(sleutel).sort().join("|");
const plekken = (ws: Widget[]) => ws.map(sleutel).join("|");

/** Alle indelingen die op dit bord passen en echt van elkaar verschillen. */
export function mogelijkeIndelingen(widgets: Widget[], bw: number, bh: number, draai = 0) {
  const gezien = new Set<string>();
  return INDELINGEN.flatMap((naam, variant) => {
    const uit = arrange(widgets, bw, bh, false, variant, draai), v = vorm(uit);
    if (gezien.has(v)) return [];
    gezien.add(v);
    return [{ naam, variant, vorm: v, widgets: uit }];
  });
}

/** Volgende stand waarin minstens één widget van plek wisselt; null als wisselen niets verandert. */
export function volgendeDraai(widgets: Widget[], bw: number, bh: number, variant: number, draai: number): number | null {
  const n = widgets.filter((w) => !w.locked).length;
  const nu = plekken(arrange(widgets, bw, bh, false, variant, draai));
  for (let d = 1; d < n; d++) if (plekken(arrange(widgets, bw, bh, false, variant, (draai + d) % n)) !== nu) return (draai + d) % n;
  return null;
}

/** Naast elkaar, onder elkaar, of één groot met de rest ernaast of eronder; null als een vak lager dan `minH` of te smal wordt. */
function vasteVorm(n: number, bw: number, bh: number, variant: number, minH: number): Rect[] | null {
  const G = ARRANGE_GAP, minW = 280;
  const vak = (x: number, y: number, w: number, h: number): Rect => ({ x: Math.floor(x), y: Math.floor(y), w: Math.floor(w), h: Math.floor(h) });
  const raster = (aantal: number, x0: number, y0: number, w: number, h: number, cols: number) => {
    const rows = Math.ceil(aantal / cols), ch = (h - G * (rows - 1)) / rows;
    return Array.from({ length: aantal }, (_, i) => {
      const r = Math.floor(i / cols), inRij = r === rows - 1 ? aantal - r * cols : cols, cw = (w - G * (inRij - 1)) / inRij;
      return vak(x0 + (i % cols) * (cw + G), y0 + r * (ch + G), cw, ch);
    });
  };
  const w = bw - 2 * G, h = bh - 2 * G, rest = n - 1;
  let uit: Rect[];
  if (variant === 3) uit = raster(n, G, G, w, h, n);
  else if (variant === 4) uit = raster(n, G, G, w, h, 1);
  else if (n < 2) return null;
  else if (variant === 5) {
    const cols = (h - G * (rest - 1)) / rest >= minH ? 1 : 2;
    const zij = Math.max(cols * minW + (cols - 1) * G, w * (cols === 1 ? 0.32 : 0.42));
    uit = [vak(G, G, w - zij - G, h), ...raster(rest, G + w - zij, G, zij, h, cols)];
  } else {
    const onder = Math.max(minH, h * 0.36);
    uit = [vak(G, G, w, h - onder - G), ...raster(rest, G, G + h - onder, w, onder, rest)];
  }
  const groot = uit[0]!;
  if (variant >= 5 && (groot.w < 400 || groot.h < 1.2 * (variant === 6 ? uit[1]!.h : 0))) return null;
  return uit.every((r) => r.w >= minW - 1 && r.h >= minH - 1) ? uit : null;
}

/** Slim: 1 groot = 50/25/25, 2 groot = 40/40/20, tools in max 2 kolommen. Variant 1 = gespiegeld, 2 = gelijk raster. */
export function smartRects(types: string[], bw: number, bh: number, variant = 0): Rect[] {
  const n = types.length;
  if (variant >= 3) {
    // Een vak wordt nooit lager dan 280 px, tenzij Automatisch dat op dit scherm ook al nodig heeft.
    const auto = smartRects(types, bw, bh, 0);
    return vasteVorm(n, bw, bh, variant, Math.min(280, ...auto.map((r) => r.h))) ?? auto;
  }
  const groot = types.map((t, i) => [t, i] as const).filter(([t]) => GROTE_WIDGETS.has(t)).map(([, i]) => i);
  const klein = types.map((_, i) => i).filter((i) => !groot.includes(i));
  const gridCols = Math.max(1, Math.min(n <= 4 ? Math.min(n, n === 4 ? 2 : n) : Math.ceil(Math.sqrt(n * bw / bh)), Math.floor((bw - ARRANGE_GAP) / (340 + ARRANGE_GAP)))); // minstens ~340 px per kolom: smaller wordt onleesbaar
  if (variant % 3 === 2 || !groot.length || !klein.length || bw < 700) return fitGrid(n, 0, bw, bh, gridCols);
  const toolCols = klein.length >= 3 ? 2 : 1;
  const inner = bw - ARRANGE_GAP;
  const frac = groot.length === 1 ? 0.5 : toolCols === 2 ? 0.4 : 0.2;
  const toolW = Math.max(toolCols * (280 + ARRANGE_GAP), Math.round(inner * frac));
  const contentW = bw - toolW;
  const colW = (contentW - ARRANGE_GAP * (groot.length + 1)) / groot.length;
  if (colW < 320) return fitGrid(n, 0, bw, bh, gridCols);
  const mirror = variant % 3 === 1;
  const out: Rect[] = new Array(n);
  const cx = mirror ? toolW - ARRANGE_GAP : 0, tx = mirror ? 0 : contentW;
  fitGrid(groot.length, cx, contentW + ARRANGE_GAP, bh, groot.length).forEach((r, i) => { out[groot[i]!] = r; });
  fitGrid(klein.length, tx, toolW, bh, toolCols).forEach((r, i) => { out[klein[i]!] = r; });
  // Steekt de kolom met hulpmiddelen onder het bord uit, dan liever een gelijk raster dat wel past.
  if (out.some((r) => r.y + r.h > bh)) {
    const raster = fitGrid(n, 0, bw, bh, gridCols);
    if (raster.every((r) => r.y + r.h <= bh)) return raster;
  }
  return out;
}

export type ResizeDir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export type WidgetMinimum = (type: string) => { w: number; h: number };

/** Deelranden bewegen als één lijn; vrije randen blijven vrij te schalen. */
export function resizeLinked(widgets: Widget[], id: string, dir: ResizeDir, dx: number, dy: number, bw: number, bh: number, minimum: WidgetMinimum): Widget[] {
  const target = widgets.find(w => w.id === id);
  if (!target || target.locked) return widgets;
  let result = widgets.map(w => ({ ...w }));
  for (const axis of ["x", "y"] as const) {
    const horizontal = axis === "x";
    const start = horizontal ? "w" : "n", end = horizontal ? "e" : "s";
    const size = horizontal ? "w" : "h";
    const other = horizontal ? "y" : "x", otherSize = horizontal ? "h" : "w";
    const atStart = dir.includes(start);
    if ((!atStart && !dir.includes(end)) || (!horizontal && target.collapsed)) continue;
    const edge = target[axis] + (atStart ? 0 : target[size]);
    const participants = new Map<string, boolean>([[id, atStart]]);
    // Verbonden segmenten op dezelfde lijn, ook één buur naast twee gestapelde widgets.
    // Alleen kolomranden (links/rechts) zijn gekoppeld; hoogte is per widget vrij.
    let changed = horizontal;
    while (changed) {
      changed = false;
      for (const w of widgets) {
        if (participants.has(w.id) || w.collapsed) continue;
        for (const [pid, side] of participants) {
          const p = widgets.find(v => v.id === pid);
          if (!p) continue;
          const overlap = p[other] < w[other] + w[otherSize] && w[other] < p[other] + p[otherSize];
          const adjoining = [GAP, ARRANGE_GAP].some(g => Math.abs(p[other] + p[otherSize] + g - w[other]) <= 4 || Math.abs(w[other] + w[otherSize] + g - p[other]) <= 4);
          for (const candidateSide of [side, !side]) {
            if (candidateSide === side ? !overlap && !adjoining : !overlap) continue;
            const candidateEdge = w[axis] + (candidateSide ? 0 : w[size]);
            const hit = [GAP, ARRANGE_GAP].some(g => Math.abs(candidateEdge - (edge + (candidateSide === atStart ? 0 : candidateSide ? g : -g))) <= 4);
            if (hit || Math.abs(candidateEdge - edge) <= 4) {
              participants.set(w.id, candidateSide); changed = true; break;
            }
          }
          if (participants.has(w.id)) break;
        }
      }
    }
    let lo = -Infinity, hi = Infinity;
    for (const w of widgets) {
      const side = participants.get(w.id);
      if (side === undefined) continue;
      if (w.locked) { lo = Math.max(lo, 0); hi = Math.min(hi, 0); }
      const min = Math.min(w[size], minimum(w.type)[size]);
      if (side) { lo = Math.max(lo, -w[axis]); hi = Math.min(hi, w[size] - min); }
      else { lo = Math.max(lo, min - w[size]); hi = Math.min(hi, Math.max(w[axis] + w[size], horizontal ? bw : bh) - w[axis] - w[size]); }
    }
    const delta = Math.min(hi, Math.max(lo, horizontal ? dx : dy));
    result = result.map(w => {
      const side = participants.get(w.id);
      if (side === undefined) return w;
      return { ...w, [axis]: w[axis] + (side ? delta : 0), [size]: w[size] + (side ? -delta : delta), scale: 1 };
    });
  }
  return result;
}

/** Windows-achtig vastklikken: zijkant = helft, hoek = kwart, bovenkant midden = heel bord. */
export function snapZone(px: number, py: number, bw: number, bh: number, rand = 28): Rect | null {
  const links = px <= rand, rechts = px >= bw - rand, boven = py <= rand, onder = py >= bh - rand;
  const hw = (bw - GAP * 3) / 2, hh = (bh - GAP * 3) / 2, fh = bh - GAP * 2;
  const xr = GAP * 2 + hw, yo = GAP * 2 + hh;
  const hoekY = py < bh * 0.25 ? "b" : py > bh * 0.75 ? "o" : "";
  if (links || rechts) {
    const x = links ? GAP : xr;
    if (boven || hoekY === "b") return { x, y: GAP, w: hw, h: hh };
    if (onder || hoekY === "o") return { x, y: yo, w: hw, h: hh };
    return { x, y: GAP, w: hw, h: fh };
  }
  if (boven) return { x: GAP, y: GAP, w: bw - GAP * 2, h: fh };
  return null;
}
