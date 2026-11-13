/** Browser-safe document geometry; zoom changes document size, not the scroll surface. */
export type ViewerFit = "width" | "page";

export function documentWidth(fit: ViewerFit, width: number, height: number, aspect: number, zoom: number) {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const base = fit === "width" ? width : Math.min(width, height * safeAspect);
  return Math.max(1, base * zoom);
}

/** Keep a little overlap so a class does not lose the line it was reading. */
export function sectionScroll(top: number, height: number, total: number, direction: -1 | 1) {
  return Math.max(0, Math.min(Math.max(0, total - height), top + direction * height * 0.8));
}