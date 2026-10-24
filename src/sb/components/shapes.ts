import type { DrawTool, ShapeTool } from "../types";

export const SHAPES: { id: ShapeTool; naam: string; icon: string; groep: "2D" | "3D" }[] = [
  { id: "lijn", naam: "Lijn", icon: "╱", groep: "2D" },
  { id: "pijl", naam: "Pijl", icon: "➚", groep: "2D" },
  { id: "rechthoek", naam: "Rechthoek", icon: "▭", groep: "2D" },
  { id: "cirkel", naam: "Cirkel", icon: "◯", groep: "2D" },
  { id: "driehoek", naam: "Driehoek", icon: "△", groep: "2D" },
  { id: "kubus", naam: "Kubus", icon: "⧈", groep: "3D" },
  { id: "balk", naam: "Balk", icon: "▱", groep: "3D" },
  { id: "cilinder", naam: "Cilinder", icon: "⌭", groep: "3D" },
  { id: "kegel", naam: "Kegel", icon: "▲", groep: "3D" },
  { id: "piramide", naam: "Piramide", icon: "◬", groep: "3D" },
  { id: "bol", naam: "Bol", icon: "◍", groep: "3D" },
];
const IDS = new Set<string>(SHAPES.map((s) => s.id));
export const isShape = (t: DrawTool): t is ShapeTool => IDS.has(t);

type P = [number, number];
export function drawShape(ctx: CanvasRenderingContext2D, t: ShapeTool, a: P, b: P, color: string, size: number) {
  const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]);
  const L = (pts: P[], close = false) => { ctx.beginPath(); ctx.moveTo(...pts[0]!); pts.slice(1).forEach((p) => ctx.lineTo(...p)); if (close) ctx.closePath(); ctx.stroke(); };
  const dashed = (pts: P[]) => { ctx.save(); ctx.setLineDash([size * 2, size * 2]); L(pts); ctx.restore(); };
  const ell = (cx: number, cy: number, rx: number, ry: number, from = 0, to = Math.PI * 2) => { ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(rx, 0.5), Math.max(ry, 0.5), 0, from, to); ctx.stroke(); };
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = "round"; ctx.lineJoin = "round";
  const d = Math.min(w, h) * 0.3; // diepte voor 3D
  switch (t) {
    case "lijn": L([a, b]); break;
    case "pijl": {
      L([a, b]);
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), k = Math.max(12, size * 4);
      L([[b[0] - k * Math.cos(ang - 0.45), b[1] - k * Math.sin(ang - 0.45)], b, [b[0] - k * Math.cos(ang + 0.45), b[1] - k * Math.sin(ang + 0.45)]]);
      break;
    }
    case "rechthoek": ctx.strokeRect(x, y, w, h); break;
    case "cirkel": ell(x + w / 2, y + h / 2, w / 2, h / 2); break;
    case "driehoek": L([[x + w / 2, y], [x + w, y + h], [x, y + h]], true); break;
    case "kubus": case "balk": {
      const s = t === "kubus" ? Math.min(w, h) - d : 0;
      const fw = t === "kubus" ? s : w - d, fh = t === "kubus" ? s : h - d;
      const fx = x, fy = y + d;
      ctx.strokeRect(fx, fy, fw, fh);
      L([[fx, fy], [fx + d, fy - d], [fx + fw + d, fy - d], [fx + fw + d, fy + fh - d], [fx + fw, fy + fh]]);
      L([[fx + fw, fy], [fx + fw + d, fy - d]]);
      dashed([[fx, fy + fh], [fx + d, fy + fh - d], [fx + fw + d, fy + fh - d]]);
      dashed([[fx + d, fy - d], [fx + d, fy + fh - d]]);
      break;
    }
    case "cilinder": {
      const ry = Math.min(h * 0.15, w * 0.25);
      ell(x + w / 2, y + ry, w / 2, ry);
      L([[x, y + ry], [x, y + h - ry]]); L([[x + w, y + ry], [x + w, y + h - ry]]);
      ell(x + w / 2, y + h - ry, w / 2, ry, 0, Math.PI);
      ctx.save(); ctx.setLineDash([size * 2, size * 2]); ell(x + w / 2, y + h - ry, w / 2, ry, Math.PI, Math.PI * 2); ctx.restore();
      break;
    }
    case "kegel": {
      const ry = Math.min(h * 0.15, w * 0.25);
      L([[x, y + h - ry], [x + w / 2, y], [x + w, y + h - ry]]);
      ell(x + w / 2, y + h - ry, w / 2, ry, 0, Math.PI);
      ctx.save(); ctx.setLineDash([size * 2, size * 2]); ell(x + w / 2, y + h - ry, w / 2, ry, Math.PI, Math.PI * 2); ctx.restore();
      break;
    }
    case "piramide": {
      const top: P = [x + w / 2, y], fl: P = [x, y + h], fr: P = [x + w - d, y + h], br: P = [x + w, y + h - d], bl: P = [x + d, y + h - d];
      L([fl, fr, br]); L([top, fl]); L([top, fr]); L([top, br]);
      dashed([fl, bl, br]); dashed([top, bl]);
      break;
    }
    case "bol": {
      const r = Math.min(w, h) / 2, cx = x + w / 2, cy = y + h / 2;
      ell(cx, cy, r, r);
      ell(cx, cy, r, r * 0.3, 0, Math.PI);
      ctx.save(); ctx.setLineDash([size * 2, size * 2]); ell(cx, cy, r, r * 0.3, Math.PI, Math.PI * 2); ctx.restore();
      break;
    }
  }
  ctx.restore();
}
