import type { Rect, Widget } from "./types";

export const HEADER_H = 64;
export const DOCK_RESERVE = 88;
/** Extra marge onder het dock (badge / safe-area). */
export const SAFE_BOTTOM = 16;
export const TITLE_H = 44;
export const GAP = 16;
export const MOBILE_BP = 768;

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
  const x = clamp(w.x, 0, bw - s.w);
  const y = mobile ? Math.max(0, w.y) : clamp(w.y, 0, bh - s.h);
  return x === w.x && y === w.y ? w : { ...w, x, y };
}

/** Rangschikken: vergrendelde widgets blijven staan, de rest wordt rij voor rij geplaatst. */
export function arrange(widgets: Widget[], bw: number, bh: number, mobile: boolean): Widget[] {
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
    const tiles = smartRects(free.map((w) => w.type), bw, bh);
    const placed = new Map(free.map((w, i) => {
      const r = tiles[i] ?? rectOf(w);
      return [w.id, { ...w, x: r.x, y: r.y, w: r.w, h: r.h, scale: 1, collapsed: false }] as const;
    }));
    return widgets.map((w) => placed.get(w.id) ?? w);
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

/** Widgets die veel ruimte nodig hebben krijgen bij rangschikken de helft van het bord. */
export const GROTE_WIDGETS = new Set(["vandaag", "planning", "screenshot", "nieuws", "aardrijkskunde", "natuurkunde", "scheikunde", "kaarten", "krijtbord", "notities", "galgje", "stl", "media", "periodiek", "tijdvakken"]);

function regio(n: number, x: number, w: number, bh: number, kolommen?: number): Rect[] {
  if (n <= 0) return [];
  const cols = kolommen ?? (n <= 3 ? 1 : 2);
  const rows = Math.ceil(n / cols);
  const ch = Math.max(200, (bh - GAP * (rows + 1)) / rows);
  const cw = (w - GAP * (cols + 1)) / cols;
  return Array.from({ length: n }, (_, i) => ({
    x: Math.floor(x + GAP + (i % cols) * (cw + GAP)), y: Math.floor(GAP + Math.floor(i / cols) * (ch + GAP)), w: Math.floor(cw), h: Math.floor(ch),
  }));
}

/** Slim rangschikken: grote widgets links (half bord), compacte tools rechts in kwarten. */
export function smartRects(types: string[], bw: number, bh: number): Rect[] {
  const groot = types.map((t, i) => [t, i] as const).filter(([t]) => GROTE_WIDGETS.has(t)).map(([, i]) => i);
  const klein = types.map((_, i) => i).filter((i) => !groot.includes(i));
  if (!groot.length || !klein.length || bw < 700) return tileRects(types.length, bw, bh);
  const links = Math.round(bw * (groot.length >= 2 ? 0.6 : 0.5)) + GAP / 2;
  const a = regio(groot.length, 0, links, bh, groot.length >= 3 ? 2 : 1);
  const b = regio(klein.length, links - GAP, bw - links + GAP, bh);
  const out: Rect[] = new Array(types.length);
  groot.forEach((idx, i) => (out[idx] = a[i]!));
  klein.forEach((idx, i) => (out[idx] = b[i]!));
  return out;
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
