import { useEffect, useMemo, useRef, useState } from "react";
import { geoGraticule10, geoMercator, geoEqualEarth, geoPath, geoCentroid } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { numericToAlpha2 } from "@/sb/iso";
import { RotateCcw, Target, X } from "lucide-react";
import type { WidgetProps } from "../registry";
import { GEBIEDEN, HOOFDSTAD, KAARTTYPEN, PROV_HOOFDSTAD, inBox, landNaam, volgendeVraag, type Gebied, type KaartType } from "../kaarten";
import { playSound } from "../audio";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useKaartGebaren } from "@/sb/gebaren";

interface Gebiedsdeel { id: string; naam: string; hoofdstad?: string | undefined; f: Feature<Geometry> }

let wereldCache: Promise<Gebiedsdeel[]> | null = null;
let provCache: Promise<Gebiedsdeel[]> | null = null;

function laadWereld() {
  wereldCache ??= import("world-atlas/countries-50m.json").then((m) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const topo = (m as any).default ?? m;
    const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry, { name: string }>;
    return fc.features.filter((f) => f.properties?.name !== "Antarctica").map((f, i) => {
      const a2 = f.id != null ? numericToAlpha2(String(f.id).padStart(3, "0")) : undefined;
      const code = a2 ?? (f.properties.name === "Kosovo" ? "XK" : undefined);
      return { id: String(f.id ?? `x${i}`), naam: landNaam(code, f.properties.name), hoofdstad: code ? HOOFDSTAD[code] : undefined, f };
    });
  });
  return wereldCache;
}
function laadProvincies() {
  provCache ??= import("../data/provincies.json").then((m) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const topo = (m as any).default ?? m;
    const key = Object.keys(topo.objects)[0];
    if (!key) return [];
    const fc = feature(topo, topo.objects[key]) as unknown as FeatureCollection<Geometry, { statnaam: string; statcode: string }>;
    return fc.features.map((f) => ({ id: f.properties.statcode, naam: f.properties.statnaam, hoofdstad: PROV_HOOFDSTAD[f.properties.statnaam], f }));
  });
  return provCache;
}

const KLEUREN = 6;
const kleurVan = (id: string) => {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `var(--sb-map-${(h % KLEUREN) + 1})`;
};

const W = 1000, H = 600;
const chip = "rounded-full px-3 py-1.5 text-xs font-semibold transition min-h-9";

export function Kaarten({ data, update }: WidgetProps) {
  const type: KaartType = data.type ?? "staatkundig";
  const gebied: Gebied = data.gebied ?? "europa";
  const namen = data.namen !== false && type !== "stom";
  const [delen, setDelen] = useState<Gebiedsdeel[] | null>(null);
  const [fout, setFout] = useState(false);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const [info, setInfo] = useState<Gebiedsdeel | null>(null);
  const [quiz, setQuiz] = useState<{ vraag: string | null; goed: number; totaal: number; flits: { id: string; ok: boolean } | null } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    let weg = false;
    setDelen(null); setFout(false); setInfo(null); setView({ k: 1, x: 0, y: 0 });
    (gebied === "nederland" ? laadProvincies() : laadWereld()).then((d) => !weg && setDelen(d)).catch(() => !weg && setFout(true));
    return () => { weg = true; };
  }, [gebied]);

  const box = (GEBIEDEN.find((g) => g.id === gebied) ?? GEBIEDEN[0])?.box ?? [[-180, -85], [180, 85]];
  const { path, zichtbaar } = useMemo(() => {
    const proj = gebied === "wereld" ? geoEqualEarth() : geoMercator();
    const [[w, s], [e, n]] = box;
    const pts: [number, number][] = [];
    for (let i = 0; i <= 4; i++) { pts.push([w + ((e - w) * i) / 4, s], [w + ((e - w) * i) / 4, n], [w, s + ((n - s) * i) / 4], [e, s + ((n - s) * i) / 4]); }
    proj.fitExtent([[12, 12], [W - 12, H - 12]], { type: "MultiPoint", coordinates: pts });
    const zichtbaar = (delen ?? []).filter((d) => inBox(geoCentroid(d.f) as [number, number], box));
    return { path: geoPath(proj), zichtbaar };
  }, [delen, gebied, box]);

  const quizIds = useMemo(() => zichtbaar.map((d) => d.id), [zichtbaar]);
  const startQuiz = () => { setInfo(null); setQuiz({ vraag: volgendeVraag(quizIds, null), goed: 0, totaal: 0, flits: null }); };
  const vraagDeel = quiz?.vraag ? zichtbaar.find((d) => d.id === quiz.vraag) : null;

  // Zoomen met wiel / trackpad, verankerd onder de cursor.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const [px, py] = gebaren.punt(e.clientX, e.clientY);
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      zoomOm(px, py, Math.exp(-dy * 0.002));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [delen]);
  const zoomOm = (px: number, py: number, f: number) => {
    const v = viewRef.current;
    const k = Math.min(12, Math.max(1, v.k * f));
    const q = k / v.k;
    zetView({ k, x: px - (px - v.x) * q, y: py - (py - v.y) * q });
  };
  // Niet verder schuiven dan dat er nog kaart in beeld blijft (een kwart van het vak mag leeg).
  const zetView = (v: { k: number; x: number; y: number }) => {
    const mx = W * 0.25, my = H * 0.25;
    const n = { k: v.k, x: Math.min(mx, Math.max(W * (1 - v.k) - mx, v.x)), y: Math.min(my, Math.max(H * (1 - v.k) - my, v.y)) };
    viewRef.current = n;
    setView(n);
  };
  // Slepen met één vinger of de muis, knijpen en schuiven met twee vingers; de kaart blijft precies onder de vingers.
  const gebaren = useKaartGebaren({ svg: svgRef, W, H, pas: "meet", kMin: 1, kMax: 12, view: () => viewRef.current, zet: zetView });


  const klik = (d: Gebiedsdeel) => {
    if (gebaren.bewogen()) return;
    if (quiz && quiz.vraag) {
      const ok = d.id === quiz.vraag;
      playSound(ok ? "goed" : "fout", 0.5);
      setQuiz({ ...quiz, goed: quiz.goed + (ok ? 1 : 0), totaal: quiz.totaal + 1, flits: { id: ok ? d.id : quiz.vraag, ok } });
      setTimeout(() => setQuiz((q) => q && { ...q, flits: null, vraag: volgendeVraag(quizIds, q.vraag) }), ok ? 700 : 1400);
      return;
    }
    setInfo(d);
  };

  const fill = (d: Gebiedsdeel) => {
    if (quiz?.flits?.id === d.id) return quiz.flits.ok ? "var(--success)" : "var(--destructive)";
    if (type === "natuurkundig") return "var(--sb-map-land)";
    if (type === "stom") return "var(--sb-map-stom)";
    return kleurVan(d.id);
  };
  const labelGrootte = 11 / view.k;

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-center gap-1.5 border-b border-border p-2">
        <select aria-label="Kaarttype" value={type} onChange={(e) => update({ type: e.target.value })} className="min-h-9 rounded-full border bg-background px-3 text-sm font-semibold">
          {KAARTTYPEN.map((t) => <option key={t.id} value={t.id}>{t.naam}</option>)}
        </select>
        <select aria-label="Gebied" value={gebied} onChange={(e) => { setQuiz(null); update({ gebied: e.target.value }); }} className="min-h-9 rounded-full border bg-background px-3 text-sm font-semibold">
          {GEBIEDEN.map((g) => <option key={g.id} value={g.id}>{g.naam}</option>)}
        </select>
        {type !== "stom" && (
          <Button variant="secondary" className={cn(chip, namen ? "bg-primary text-primary-foreground" : "bg-muted")} aria-pressed={namen} onClick={() => update({ namen: !namen })}>Namen tonen</Button>
        )}
        <Button variant="secondary" className={cn(chip, "bg-muted")} onClick={() => setView({ k: 1, x: 0, y: 0 })}><RotateCcw className="mr-1 inline h-3.5 w-3.5" />Hele gebied</Button>
        {quiz ? (
          <Button variant="secondary" className={cn(chip, "bg-accent text-accent-foreground")} onClick={() => setQuiz(null)}><X className="mr-1 inline h-3.5 w-3.5" />Stop quiz</Button>
        ) : (
          <Button variant="secondary" className={cn(chip, "bg-accent text-accent-foreground")} disabled={!delen} onClick={startQuiz}><Target className="mr-1 inline h-3.5 w-3.5" />Quiz</Button>
        )}
      </div>

      {quiz && (
        <div className="flex items-center justify-center gap-4 bg-muted/60 px-3 py-1.5 text-center">
          <span className="text-[clamp(1rem,4cqw,2.2rem)] font-bold">Klik op: <span className="text-accent">{vraagDeel?.naam ?? "…"}</span></span>
          <span className="rounded-full bg-card px-3 py-1 text-sm font-bold tabular-nums">{quiz.goed} / {quiz.totaal} goed</span>
        </div>
      )}

      <div className={cn("relative min-h-0 flex-1 overflow-hidden", type === "natuurkundig" ? "bg-[var(--sb-map-zee-diep)]" : "bg-[var(--sb-map-zee)]")}>
        {!delen && !fout && <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-muted-foreground">Kaart laden…</div>}
        {fout && <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-destructive">Kaart kon niet laden.</div>}
        {delen && (
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
            {...gebaren.handlers} role="img" aria-label="Kaart">
            <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
              {type === "natuurkundig" && <path d={path(geoGraticule10()) ?? ""} fill="none" stroke="var(--sb-map-raster)" strokeWidth={0.6 / view.k} />}
              {delen.map((d) => (
                <path key={d.id} d={path(d.f) ?? ""} fill={fill(d)} stroke="var(--sb-map-grens)" strokeWidth={(type === "natuurkundig" ? 0.3 : 0.8) / view.k}
                  className="cursor-pointer transition-[fill] hover:brightness-110" onClick={() => klik(d)}>
                  <title>{quiz ? "" : d.naam}</title>
                </path>
              ))}
              {namen && !quiz && zichtbaar.map((d) => {
                // Naam op het grootste deel van het land (anders trekt bv. Svalbard Noorwegen de zee in).
                const g = d.f.geometry as { type: string; coordinates: unknown[] } | null;
                const hoofd = g?.type === "MultiPolygon"
                  ? g.coordinates.map((c) => ({ type: "Polygon", coordinates: c }) as never).reduce((a, b) => (path.area(b) > path.area(a) ? b : a))
                  : d.f;
                const c = path.centroid(hoofd);
                const [[x0, y0], [x1, y1]] = path.bounds(hoofd);
                if (!Number.isFinite(c[0]) || (x1 - x0) * view.k < 28 || (y1 - y0) * view.k < 12) return null;
                return <text key={d.id} x={c[0]} y={c[1]} textAnchor="middle" dominantBaseline="middle" fontSize={labelGrootte} fontWeight={700}
                  fill="var(--sb-map-tekst)" stroke="var(--sb-map-halo)" strokeWidth={2.5 / view.k} paintOrder="stroke" pointerEvents="none">{d.naam}</text>;
              })}
            </g>
          </svg>
        )}
        <div className="absolute bottom-2 right-2 flex flex-col gap-1">
          <Button variant="secondary" aria-label="Inzoomen" className="h-10 w-10 rounded-lg bg-card text-lg font-bold shadow" onClick={() => zoomOm(W / 2, H / 2, 1.5)}>+</Button>
          <Button variant="secondary" aria-label="Uitzoomen" className="h-10 w-10 rounded-lg bg-card text-lg font-bold shadow" onClick={() => zoomOm(W / 2, H / 2, 1 / 1.5)}>−</Button>
        </div>
        {info && (
          <div className="absolute left-1/2 top-3 z-10 w-[min(90%,20rem)] -translate-x-1/2 rounded-xl border bg-card p-3 text-center shadow-xl">
            <Button variant="secondary" aria-label="Sluiten" className="absolute right-1 top-1 rounded-md p-1 text-muted-foreground hover:bg-muted" onClick={() => setInfo(null)}><X className="h-4 w-4" /></Button>
            <p className="text-xl font-bold">{info.naam}</p>
            <p className="text-sm text-muted-foreground">{info.hoofdstad ? <>Hoofdstad: <b className="text-foreground">{info.hoofdstad}</b></> : "Hoofdstad onbekend"}</p>
          </div>
        )}
      </div>
      <p className="truncate border-t border-border px-2 py-0.5 text-center text-[10px] text-muted-foreground">
        Kaartdata: {gebied === "nederland" ? "CBS/PDOK via cartomap" : "Natural Earth (publiek domein)"}
      </p>
    </div>
  );
}
