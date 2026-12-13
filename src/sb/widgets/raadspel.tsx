import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { geoEqualEarth, geoGraticule10, geoPath, geoInterpolate } from "d3-geo";
import {
  Compass,
  Image as ImageIcon,
  Map as MapIcon,
  Minus,
  Plus,
  RotateCcw,
  SkipForward,
  Users,
  User,
} from "lucide-react";
import type { WidgetProps } from "../registry";
import { loadAtlas, type AtlasLand } from "../atlas";
import { BEKENDE_PLEKKEN, RAAD_PLEKKEN } from "../data/raadspel-plekken";
import {
  afstandKm,
  afstandTekst,
  oordeel,
  punten,
  verversBeeld,
  zoekPlek,
  MAPILLARY_TOKEN,
  NIVEAUS,
  type LatLon,
  type Niveau,
  type RaadPlek,
} from "../raadspel";
import { playSound } from "../audio";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Modus = "klas" | "teams";
type TeamId = "a" | "b" | "klas";
interface Uitslag {
  plek: RaadPlek;
  gokken: Partial<Record<TeamId, LatLon>>;
}
interface Spel {
  modus: Modus;
  rondes: number;
  niveau: Niveau;
  fase: "start" | "spelen" | "einde";
  ronde: number; // 1-based
  plek: RaadPlek | null;
  gokken: Partial<Record<TeamId, LatLon>>;
  onthuld: boolean;
  scores: Partial<Record<TeamId, number>>;
  historie: Uitslag[];
  beurt: TeamId;
}

export const TEAM: Record<TeamId, { naam: string; kleur: string }> = {
  klas: { naam: "Klas", kleur: "var(--primary)" },
  a: { naam: "Team Rood", kleur: "#E5484D" },
  b: { naam: "Team Blauw", kleur: "#2563EB" },
};
const ANTWOORD = "#16A34A";
const teamsVan = (m: Modus): TeamId[] => (m === "teams" ? ["a", "b"] : ["klas"]);

export const raadspelDefaults = () => ({
  modus: "teams",
  rondes: 5,
  niveau: "bekend",
  fase: "start",
  ronde: 0,
  plek: null,
  gokken: {},
  onthuld: false,
  scores: {},
  historie: [],
  beurt: "a",
});

// ---------------------------------------------------------------- 360°-kijker
function Kijker360({
  url,
  groot,
  kijk,
  onFout,
}: {
  url: string;
  groot?: string | undefined;
  kijk?: number | undefined;
  onFout: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ zoom: (f: number) => void; reset: () => void } | null>(null);
  const [laden, setLaden] = useState(true);
  // Via een ref: een nieuwe onFout-functie mag de kijker (WebGL) niet opnieuw opbouwen.
  const foutRef = useRef(onFout);
  foutRef.current = onFout;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let weg = false;
    let opruimen = () => {};
    setLaden(true);
    (async () => {
      const THREE = await import("three");
      if (weg) return;
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.domElement.style.cssText =
        "width:100%;height:100%;display:block;touch-action:none;cursor:grab";
      el.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1100);
      const geo = new THREE.SphereGeometry(500, 60, 40);
      geo.scale(-1, 1, 1);
      const mat = new THREE.MeshBasicMaterial({ color: 0xeeeeee });
      scene.add(new THREE.Mesh(geo, mat));
      const begin = kijk ?? 180; // 180 = midden van de foto (rijrichting van de camera)
      const beginLat = kijk == null ? 0 : 8; // bij een bekend gebouw iets omhoog kijken
      let lon = begin,
        lat = beginLat,
        fov = 75;
      const teken = () => {
        lat = Math.max(-85, Math.min(85, lat));
        const phi = THREE.MathUtils.degToRad(90 - lat),
          theta = THREE.MathUtils.degToRad(lon);
        camera.fov = fov;
        camera.updateProjectionMatrix();
        camera.lookAt(
          500 * Math.sin(phi) * Math.cos(theta),
          500 * Math.cos(phi),
          500 * Math.sin(phi) * Math.sin(theta),
        );
        renderer.render(scene, camera);
      };
      const maat = () => {
        const w = el.clientWidth || 1,
          h = el.clientHeight || 1;
        // Het bord schaalt de interface (zoom); render op de echte schermpixels, anders wordt de foto wazig.
        const schaal = el.getBoundingClientRect().width / w || 1;
        renderer.setPixelRatio(Math.min(3, (window.devicePixelRatio || 1) * schaal));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        teken();
      };
      const ro = new ResizeObserver(maat);
      ro.observe(el);
      // Eigen loader: geen referrer naar Mapillary, en te grote originelen verkleinen tot wat de GPU aankan.
      const maxTex = Math.min(8192, renderer.capabilities.maxTextureSize || 4096);
      const laad = (src: string) =>
        new Promise<InstanceType<typeof THREE.Texture>>((ok, mis) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.referrerPolicy = "no-referrer";
          img.decoding = "async";
          img.onload = () => {
            let bron: HTMLImageElement | HTMLCanvasElement = img;
            if (img.naturalWidth > maxTex) {
              const c = document.createElement("canvas");
              c.width = maxTex;
              c.height = Math.round((maxTex * img.naturalHeight) / img.naturalWidth);
              c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
              bron = c;
            }
            const tex = new THREE.Texture(bron);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
            tex.needsUpdate = true;
            ok(tex);
          };
          img.onerror = () => mis(new Error("foto"));
          img.src = src;
        });
      const zet = (tex: InstanceType<typeof THREE.Texture>) => {
        if (weg) {
          tex.dispose();
          return;
        }
        mat.map?.dispose();
        mat.map = tex;
        mat.color.set(0xffffff);
        mat.needsUpdate = true;
        teken();
      };
      laad(url).then(
        (tex) => {
          zet(tex);
          setLaden(false);
          // Grote schermen: daarna op de achtergrond het scherpe origineel.
          const pixels = el.getBoundingClientRect().width * (window.devicePixelRatio || 1);
          if (groot && pixels > 1400) laad(groot).then(zet, () => {});
        },
        () => {
          if (!weg) foutRef.current();
        },
      );
      // Slepen = rondkijken, twee vingers of wiel = zoomen.
      const wijzers = new Map<number, { x: number; y: number }>();
      let knijp = 0;
      const neer = (e: PointerEvent) => {
        renderer.domElement.setPointerCapture(e.pointerId);
        wijzers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        renderer.domElement.style.cursor = "grabbing";
      };
      const beweeg = (e: PointerEvent) => {
        const v = wijzers.get(e.pointerId);
        if (!v) return;
        if (wijzers.size === 2) {
          const [p, q] = [...wijzers.values()];
          const d0 = Math.hypot(p!.x - q!.x, p!.y - q!.y);
          wijzers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          const [p2, q2] = [...wijzers.values()];
          const d1 = Math.hypot(p2!.x - q2!.x, p2!.y - q2!.y);
          if (knijp && d0 > 0) fov = Math.max(25, Math.min(95, fov * (d0 / d1)));
          knijp = 1;
        } else {
          const graad = fov / (el.clientHeight || 1);
          lon -= (e.clientX - v.x) * graad;
          lat += (e.clientY - v.y) * graad;
          wijzers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        teken();
      };
      const op = (e: PointerEvent) => {
        wijzers.delete(e.pointerId);
        if (wijzers.size < 2) knijp = 0;
        if (!wijzers.size) renderer.domElement.style.cursor = "grab";
      };
      const wiel = (e: WheelEvent) => {
        e.preventDefault();
        fov = Math.max(25, Math.min(95, fov * Math.exp(e.deltaY * 0.001)));
        teken();
      };
      const c = renderer.domElement;
      c.addEventListener("pointerdown", neer);
      c.addEventListener("pointermove", beweeg);
      c.addEventListener("pointerup", op);
      c.addEventListener("pointercancel", op);
      c.addEventListener("wheel", wiel, { passive: false });
      api.current = {
        zoom: (f) => {
          fov = Math.max(25, Math.min(95, fov * f));
          teken();
        },
        reset: () => {
          lon = begin;
          lat = beginLat;
          fov = 75;
          teken();
        },
      };
      maat();
      opruimen = () => {
        ro.disconnect();
        mat.map?.dispose();
        mat.dispose();
        geo.dispose();
        renderer.dispose();
        c.remove();
        api.current = null;
      };
    })();
    return () => {
      weg = true;
      opruimen();
    };
  }, [url, groot, kijk]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-200">
      <div
        ref={host}
        className="absolute inset-0"
        aria-label="360°-foto: sleep om rond te kijken"
        role="img"
      />
      {laden && (
        <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-slate-600">
          Foto laden…
        </div>
      )}
      <div className="absolute bottom-2 left-2 flex gap-1">
        <Button
          variant="secondary"
          aria-label="Inzoomen op foto"
          className="h-11 w-11 rounded-lg bg-card/90 shadow"
          onClick={() => api.current?.zoom(0.8)}
        >
          <Plus className="h-5 w-5" />
        </Button>
        <Button
          variant="secondary"
          aria-label="Uitzoomen op foto"
          className="h-11 w-11 rounded-lg bg-card/90 shadow"
          onClick={() => api.current?.zoom(1.25)}
        >
          <Minus className="h-5 w-5" />
        </Button>
        <Button
          variant="secondary"
          aria-label="Terug naar beginrichting"
          className="h-11 w-11 rounded-lg bg-card/90 shadow"
          onClick={() => api.current?.reset()}
        >
          <Compass className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- wereldkaart
const W = 1000,
  H = 520;
function RaadKaart({
  gokken,
  antwoord,
  kleur,
  wie,
  onTik,
}: {
  gokken: Partial<Record<TeamId, LatLon>>;
  antwoord: LatLon | null;
  kleur: string;
  wie: string;
  onTik: ((p: LatLon) => void) | null;
}) {
  const [landen, setLanden] = useState<AtlasLand[] | null>(null);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  // Het zichtbare kader (viewBox) volgt de vorm van het vak, zodat de kaart het vak vult in plaats van met witte stroken.
  const [vb, setVb] = useState({ x: 0, y: 0, w: W, h: H });
  const vbRef = useRef(vb);
  vbRef.current = vb;
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const a = (el.clientWidth || 1) / (el.clientHeight || 1);
      setVb(
        a >= W / H
          ? { x: -(H * a - W) / 2, y: 0, w: H * a, h: H }
          : { x: 0, y: -(W / a - H) / 2, w: W, h: W / a },
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    let weg = false;
    loadAtlas().then(
      (l) => !weg && setLanden(l.filter((x) => x.naam !== "Antarctica" && x.id !== "010")),
    );
    return () => {
      weg = true;
    };
  }, []);
  const proj = useMemo(
    () =>
      geoEqualEarth().fitExtent(
        [
          [6, 6],
          [W - 6, H - 6],
        ],
        { type: "Sphere" },
      ),
    [],
  );
  const path = useMemo(() => geoPath(proj), [proj]);
  const landPaden = useMemo(
    () => (landen ?? []).map((l, i) => ({ id: `${l.id}-${i}`, d: path(l.f) ?? "" })),
    [landen, path],
  );
  const raster = useMemo(() => path(geoGraticule10()) ?? "", [path]);
  const bol = useMemo(() => path({ type: "Sphere" }) ?? "", [path]);

  function naarKaart(cx: number, cy: number) {
    const r = svgRef.current!.getBoundingClientRect();
    const v = vbRef.current,
      s = r.width / v.w;
    return { px: v.x + (cx - r.left) / s, py: v.y + (cy - r.top) / s, s };
  }
  const zoomOm = useCallback((px: number, py: number, f: number) => {
    const v = viewRef.current;
    const k = Math.min(40, Math.max(1, v.k * f));
    const q = k / v.k;
    setView({ k, x: px - (px - v.x) * q, y: py - (py - v.y) * q });
  }, []);
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const m = naarKaart(e.clientX, e.clientY);
      zoomOm(m.px, m.py, Math.exp(-e.deltaY * (e.deltaMode ? 16 : 1) * 0.002));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomOm]);

  // Na onthullen: in beeld brengen van antwoord en gokken.
  const antwoordKey = antwoord ? antwoord.join(",") : "";
  useEffect(() => {
    if (!antwoord) return;
    const pts = [antwoord, ...Object.values(gokken)]
      .map((p) => proj([p![1], p![0]]))
      .filter(Boolean) as [number, number][];
    const xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys);
    const v = vbRef.current;
    const k = Math.min(
      12,
      Math.max(
        1,
        Math.min((v.w * 0.65) / Math.max(1, x1 - x0), (v.h * 0.65) / Math.max(1, y1 - y0)),
      ),
    );
    setView({ k, x: v.x + v.w / 2 - ((x0 + x1) / 2) * k, y: v.y + v.h / 2 - ((y0 + y1) / 2) * k });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [antwoordKey]);

  // Slepen = verschuiven; tikken zonder slepen = gok plaatsen. Twee vingers = zoomen.
  const sleep = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(
    null,
  );
  const vingers = useRef(new Map<number, { x: number; y: number }>());
  const down = (e: React.PointerEvent) => {
    vingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    sleep.current = {
      x: e.clientX,
      y: e.clientY,
      vx: view.x,
      vy: view.y,
      moved: vingers.current.size > 1,
    };
  };
  const move = (e: React.PointerEvent) => {
    const oud = vingers.current.get(e.pointerId);
    if (!oud) return;
    if (vingers.current.size === 2) {
      const [p, q] = [...vingers.current.values()];
      const d0 = Math.hypot(p!.x - q!.x, p!.y - q!.y);
      vingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [p2, q2] = [...vingers.current.values()];
      const d1 = Math.hypot(p2!.x - q2!.x, p2!.y - q2!.y);
      const m = naarKaart((p2!.x + q2!.x) / 2, (p2!.y + q2!.y) / 2);
      if (d0 > 0) zoomOm(m.px, m.py, d1 / d0);
      if (sleep.current) sleep.current.moved = true;
      return;
    }
    vingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const s = sleep.current;
    if (!s || !svgRef.current) return;
    const dx = e.clientX - s.x,
      dy = e.clientY - s.y;
    if (!s.moved && Math.hypot(dx, dy) < 6) return;
    if (!s.moved) {
      s.moved = true;
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    }
    const { s: schaal } = naarKaart(0, 0);
    setView((v) => ({ ...v, x: s.vx + dx / schaal, y: s.vy + dy / schaal }));
  };
  const up = (e: React.PointerEvent) => {
    vingers.current.delete(e.pointerId);
    const s = sleep.current;
    if (vingers.current.size === 0) sleep.current = null;
    if (!s || s.moved || !onTik || vingers.current.size) return;
    const { px, py } = naarKaart(e.clientX, e.clientY);
    const v = viewRef.current;
    const ll = proj.invert?.([(px - v.x) / v.k, (py - v.y) / v.k]);
    if (!ll || !Number.isFinite(ll[0]) || !Number.isFinite(ll[1])) return;
    // Alleen binnen de wereldbol (Equal Earth rekent ook buiten de rand iets uit).
    const terug = proj(ll);
    if (!terug || Math.hypot(terug[0] - (px - v.x) / v.k, terug[1] - (py - v.y) / v.k) > 1) return;
    onTik([ll[1], ll[0]]);
  };

  const pin = (p: LatLon, c: string, label: string) => {
    const xy = proj([p[1], p[0]]);
    if (!xy) return null;
    const r = 7 / view.k;
    return (
      <g key={label} transform={`translate(${xy[0]} ${xy[1]})`} pointerEvents="none">
        <circle r={r * 1.9} fill={c} opacity={0.22} />
        <circle r={r} fill={c} stroke="#fff" strokeWidth={2.5 / view.k} />
      </g>
    );
  };
  const lijn = (a: LatLon, b: LatLon, c: string, key: string) => {
    const ip = geoInterpolate([a[1], a[0]], [b[1], b[0]]);
    const coords = Array.from({ length: 33 }, (_, i) => ip(i / 32));
    return (
      <path
        key={key}
        d={path({ type: "LineString", coordinates: coords }) ?? ""}
        fill="none"
        stroke={c}
        strokeWidth={2.5 / view.k}
        strokeDasharray={`${8 / view.k} ${6 / view.k}`}
        pointerEvents="none"
      />
    );
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--sb-map-zee)]">
      {!landen && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-semibold text-muted-foreground">
          Kaart laden…
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        preserveAspectRatio="xMidYMid meet"
        className={cn(
          "h-full w-full touch-none select-none",
          onTik ? "cursor-crosshair" : "cursor-grab",
        )}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={(e) => {
          vingers.current.delete(e.pointerId);
          sleep.current = null;
        }}
        role="img"
        aria-label="Wereldkaart: tik om te gokken, sleep om te verschuiven"
      >
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          <path
            d={bol}
            fill="var(--sb-map-zee)"
            stroke="var(--sb-map-grens)"
            strokeOpacity={0.3}
            strokeWidth={1 / view.k}
          />
          <path
            d={raster}
            fill="none"
            stroke="var(--sb-map-grens)"
            strokeOpacity={0.12}
            strokeWidth={0.6 / view.k}
          />
          {landPaden.map((l) => (
            <path
              key={l.id}
              d={l.d}
              fill="var(--sb-map-stom)"
              stroke="var(--sb-map-grens)"
              strokeOpacity={0.55}
              strokeWidth={0.6 / view.k}
            />
          ))}
          {antwoord &&
            (Object.entries(gokken) as [TeamId, LatLon][]).map(([t, g]) =>
              lijn(g, antwoord, TEAM[t].kleur, `l${t}`),
            )}
          {(Object.entries(gokken) as [TeamId, LatLon][]).map(([t, g]) => pin(g, TEAM[t].kleur, t))}
          {antwoord && pin(antwoord, ANTWOORD, "antwoord")}
        </g>
      </svg>
      <div className="absolute bottom-2 right-2 flex flex-col gap-1">
        <Button
          variant="secondary"
          aria-label="Kaart inzoomen"
          className="h-11 w-11 rounded-lg bg-card shadow"
          onClick={() => zoomOm(vb.x + vb.w / 2, vb.y + vb.h / 2, 1.6)}
        >
          <Plus className="h-5 w-5" />
        </Button>
        <Button
          variant="secondary"
          aria-label="Kaart uitzoomen"
          className="h-11 w-11 rounded-lg bg-card shadow"
          onClick={() => zoomOm(vb.x + vb.w / 2, vb.y + vb.h / 2, 1 / 1.6)}
        >
          <Minus className="h-5 w-5" />
        </Button>
        <Button
          variant="secondary"
          aria-label="Hele wereld"
          className="h-11 w-11 rounded-lg bg-card shadow"
          onClick={() => setView({ k: 1, x: 0, y: 0 })}
        >
          <RotateCcw className="h-5 w-5" />
        </Button>
      </div>
      {onTik && (
        <span
          className="pointer-events-none absolute left-2 top-2 rounded-full bg-card/90 px-3 py-1 text-sm font-semibold shadow"
          style={{ color: kleur }}
        >
          {wie ? `${wie}: tik waar je denkt` : "Tik waar je denkt"}
        </span>
      )}
    </div>
  );
}

/** "Plek zoeken… 3 s": laat zien dat er iets gebeurt, ook op een traag schoolnetwerk. */
function Wacht() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setS(Math.floor((Date.now() - t0) / 1000)), 500);
    return () => clearInterval(id);
  }, []);
  return (
    <p className="font-semibold text-muted-foreground tabular-nums" role="status">
      Plek zoeken…{s >= 1 ? ` ${s} s` : ""}
    </p>
  );
}

// ---------------------------------------------------------------- spel
export function Raadspel({ data, update }: WidgetProps) {
  const spel: Spel = { ...(raadspelDefaults() as unknown as Spel), ...data };
  const teams = teamsVan(spel.modus);
  const [fout, setFout] = useState<string | null>(null);
  const [zoeken, setZoeken] = useState(false);
  const [paneel, setPaneel] = useState<"foto" | "kaart">("foto");
  const host = useRef<HTMLDivElement>(null);
  const [breed, setBreed] = useState(true);
  useEffect(() => {
    void loadAtlas();
  }, []); // kaart alvast laden, zodat de eerste tik telt
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      setBreed(el.clientWidth >= 640 && el.clientWidth / Math.max(1, el.clientHeight) >= 1.15),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // De volgende plek wordt alvast gezocht terwijl de klas nog raadt, zodat "Volgende plek" meteen verder kan.
  const voorraad = useRef<Promise<RaadPlek> | null>(null);
  const zoek = () =>
    zoekPlek(spel.niveau === "bekend" ? BEKENDE_PLEKKEN : RAAD_PLEKKEN, MAPILLARY_TOKEN, {
      niveau: spel.niveau,
      vermijd: (spel.historie ?? [])
        .map((h) => h.plek)
        .concat(spel.plek ? [spel.plek] : [])
        .flatMap((p) => [p.plaats, p.land]),
    });
  const bezig = spel.fase === "spelen" && !!spel.plek && spel.ronde < spel.rondes;
  useEffect(() => {
    if (!bezig || voorraad.current) return;
    const p = zoek();
    p.catch(() => {
      if (voorraad.current === p) voorraad.current = null;
    });
    voorraad.current = p;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bezig, spel.ronde]);

  const nieuwePlek = async (basis: Partial<Spel>) => {
    setFout(null);
    setZoeken(true);
    try {
      const klaar = voorraad.current;
      voorraad.current = null;
      const plek = await (klaar ?? zoek()).catch(() => zoek());
      update({
        ...basis,
        plek,
        gokken: {},
        onthuld: false,
        beurt: teamsVan((basis.modus ?? spel.modus) as Modus)[0],
      });
      setPaneel("foto");
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      setFout(
        m === "geen-sleutel"
          ? "De sleutel voor de straatbeelden ontbreekt nog."
          : m === "sleutel-fout"
            ? "De sleutel voor de straatbeelden werkt niet."
            : "Geen straatbeeld gevonden. Controleer de internetverbinding en probeer het nog eens.",
      );
    } finally {
      setZoeken(false);
    }
  };
  // Mapillary-links verlopen na een tijd: bij een bewaarde ronde eerst een verse link vragen.
  const ververst = useRef<string | null>(null);
  const plekRef = useRef(spel.plek);
  plekRef.current = spel.plek;
  const fotoFout = useCallback(() => {
    const p = plekRef.current;
    if (p && ververst.current !== p.id) {
      ververst.current = p.id;
      void verversBeeld(p.id).then((url) => {
        if (url && plekRef.current?.id === p.id) update({ plek: { ...p, ...url } });
        else setFout("Deze foto laadt niet. Kies een andere plek.");
      });
      return;
    }
    setFout("Deze foto laadt niet. Kies een andere plek.");
  }, [update]);

  const start = (modus: Modus) =>
    nieuwePlek({ modus, fase: "spelen", ronde: 1, scores: {}, historie: [] });
  const tik = (p: LatLon) => {
    if (spel.onthuld || !spel.plek) return;
    const beurt = teams.includes(spel.beurt) ? spel.beurt : teams[0]!;
    const gokken = { ...spel.gokken, [beurt]: p };
    const volgende = teams.find((t) => !gokken[t]) ?? beurt;
    update({ gokken, beurt: volgende });
  };
  const onthul = () => {
    if (!spel.plek) return;
    const antwoord: LatLon = [spel.plek.lat, spel.plek.lon];
    const scores = { ...spel.scores };
    for (const t of teams) {
      const g = spel.gokken[t];
      scores[t] = (scores[t] ?? 0) + (g ? punten(afstandKm(g, antwoord)) : 0);
    }
    update({
      onthuld: true,
      scores,
      historie: [...(spel.historie ?? []), { plek: spel.plek, gokken: spel.gokken }],
    });
    setPaneel("kaart");
    playSound("goed", 0.45);
  };
  const volgende = () => {
    if (spel.ronde >= spel.rondes) {
      update({ fase: "einde" });
      playSound("tada", 0.5);
      return;
    }
    void nieuwePlek({ ronde: spel.ronde + 1 });
  };
  const opnieuw = () =>
    update({
      fase: "start",
      plek: null,
      gokken: {},
      onthuld: false,
      scores: {},
      historie: [],
      ronde: 0,
    });

  const fs = "clamp(13px, 2.6cqmin, 22px)";
  const antwoord: LatLon | null = spel.onthuld && spel.plek ? [spel.plek.lat, spel.plek.lon] : null;
  const actief = teams.includes(spel.beurt) ? spel.beurt : teams[0]!;
  const alleGokken = teams.every((t) => spel.gokken[t]);
  const eenGok = teams.some((t) => spel.gokken[t]);

  // ---- startscherm
  if (spel.fase === "start" || (!spel.plek && spel.fase === "spelen")) {
    return (
      <div
        ref={host}
        className="@container flex h-full flex-col items-center justify-center gap-[3cqmin] overflow-hidden p-4 text-center"
        style={{ fontSize: fs }}
      >
        <div>
          <p className="font-bold leading-tight" style={{ fontSize: "clamp(22px, 7cqmin, 64px)" }}>
            Waar leggie dan?
          </p>
          <p className="mt-1 text-muted-foreground">
            Kijk rond op een plek op aarde en tik op de kaart waar je denkt dat het is.
          </p>
        </div>
        <div
          role="group"
          aria-label="Moeilijkheid"
          className="flex flex-wrap items-stretch justify-center gap-2"
        >
          {NIVEAUS.map((n) => (
            <button
              key={n.id}
              type="button"
              aria-pressed={spel.niveau === n.id}
              onClick={() => update({ niveau: n.id })}
              className={cn(
                "flex min-h-11 flex-col items-center justify-center rounded-xl border-2 px-3 py-1.5 transition @[36rem]:min-h-14 @[36rem]:min-w-[9em] @[36rem]:px-4",
                spel.niveau === n.id
                  ? "border-primary bg-primary/10"
                  : "border-transparent bg-muted hover:bg-muted/70",
              )}
            >
              <span className="font-bold">{n.naam}</span>
              <span className="hidden text-[0.75em] text-muted-foreground @[36rem]:inline">
                {n.uitleg}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="font-semibold">Rondes</span>
          {[3, 5, 10].map((n) => (
            <Button
              key={n}
              variant={spel.rondes === n ? "default" : "secondary"}
              className="h-11 min-w-11 px-4"
              aria-pressed={spel.rondes === n}
              onClick={() => update({ rondes: n })}
            >
              {n}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Button
            className="h-auto min-h-12 gap-2 px-4 py-2 text-[1em] @[36rem]:min-h-14 @[36rem]:px-6 @[36rem]:py-3"
            disabled={zoeken}
            onClick={() => start("teams")}
          >
            <Users className="h-6 w-6" />
            Twee teams
          </Button>
          <Button
            variant="secondary"
            className="h-auto min-h-12 gap-2 px-4 py-2 text-[1em] @[36rem]:min-h-14 @[36rem]:px-6 @[36rem]:py-3"
            disabled={zoeken}
            onClick={() => start("klas")}
          >
            <User className="h-6 w-6" />
            Hele klas samen
          </Button>
        </div>
        {zoeken && <Wacht />}
        {fout && <p className="font-semibold text-destructive">{fout}</p>}
        <p className="text-[0.75em] text-muted-foreground">
          Straatbeelden komen live van Mapillary (Meta, VS; CC BY-SA). Er gaan geen leerlinggegevens
          mee. Kaart: Natural Earth.
        </p>
      </div>
    );
  }

  // ---- eindstand
  if (spel.fase === "einde") {
    const best = Math.max(...teams.map((t) => spel.scores[t] ?? 0));
    const winnaars = teams.filter((t) => (spel.scores[t] ?? 0) === best);
    return (
      <div
        ref={host}
        className="@container flex h-full flex-col items-center justify-center gap-[3cqmin] overflow-hidden p-4 text-center"
        style={{ fontSize: fs }}
      >
        <p className="font-bold" style={{ fontSize: "clamp(22px, 6cqmin, 56px)" }}>
          {spel.modus === "klas"
            ? "Eindscore"
            : winnaars.length > 1
              ? "Gelijkspel!"
              : `${TEAM[winnaars[0]!].naam} wint!`}
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          {teams.map((t) => (
            <div
              key={t}
              className="min-w-40 rounded-2xl border-2 bg-card px-6 py-3"
              style={{ borderColor: TEAM[t].kleur }}
            >
              <p className="font-semibold" style={{ color: TEAM[t].kleur }}>
                {TEAM[t].naam}
              </p>
              <p
                className="font-bold tabular-nums"
                style={{ fontSize: "clamp(26px, 8cqmin, 72px)" }}
              >
                {(spel.scores[t] ?? 0).toLocaleString("nl-NL")}
              </p>
              <p className="text-[0.8em] text-muted-foreground">
                van {(spel.rondes * 1000).toLocaleString("nl-NL")}
              </p>
            </div>
          ))}
        </div>
        <ol className="max-w-full text-[0.85em] text-muted-foreground">
          {(spel.historie ?? []).map((h, i) => (
            <li key={i} className="truncate">
              {i + 1}. {h.plek.bekend ? "" : "in de buurt van "}
              {h.plek.plaats}, {h.plek.land}
            </li>
          ))}
        </ol>
        <Button className="h-12 px-6" onClick={opnieuw}>
          <RotateCcw className="mr-2 h-5 w-5" />
          Nieuw spel
        </Button>
      </div>
    );
  }

  // ---- ronde
  const plek = spel.plek!;
  const foto = <Kijker360 url={plek.beeld} groot={plek.groot} kijk={plek.kijk} onFout={fotoFout} />;
  const kaart = (
    <RaadKaart
      gokken={spel.gokken}
      antwoord={antwoord}
      kleur={TEAM[actief].kleur}
      wie={spel.modus === "teams" ? TEAM[actief].naam : ""}
      onTik={spel.onthuld ? null : tik}
    />
  );

  return (
    <div
      ref={host}
      className="@container flex h-full flex-col overflow-hidden"
      style={{ fontSize: fs }}
    >
      {/* kopregel: ronde, scores, beurt */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-2 py-1.5">
        <span className="font-semibold tabular-nums">
          Ronde {spel.ronde}/{spel.rondes}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {teams.map((t) => (
            <button
              key={t}
              type="button"
              disabled={spel.onthuld}
              onClick={() => update({ beurt: t })}
              aria-pressed={actief === t && !spel.onthuld}
              className={cn(
                "flex min-h-10 items-center gap-2 rounded-full border-2 px-3 font-semibold tabular-nums transition",
                actief === t && !spel.onthuld ? "bg-card shadow" : "border-transparent bg-muted",
              )}
              style={{ borderColor: actief === t && !spel.onthuld ? TEAM[t].kleur : undefined }}
            >
              <span className="h-3 w-3 rounded-full" style={{ background: TEAM[t].kleur }} />
              {spel.modus === "teams" ? TEAM[t].naam : "Score"}{" "}
              <b>{(spel.scores[t] ?? 0).toLocaleString("nl-NL")}</b>
              {spel.gokken[t] && !spel.onthuld && (
                <span className="text-[0.8em] text-muted-foreground">
                  <span className="hidden @[36rem]:inline">gegokt</span>
                  <span className="@[36rem]:hidden" aria-label="gegokt">
                    ✓
                  </span>
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-1.5">
          {!breed && (
            <div
              role="group"
              aria-label="Foto of kaart"
              className="flex rounded-full bg-muted p-0.5"
            >
              <Button
                variant={paneel === "foto" ? "default" : "ghost"}
                className="h-10 rounded-full px-3"
                onClick={() => setPaneel("foto")}
              >
                <ImageIcon className="mr-1 h-4 w-4" />
                Foto
              </Button>
              <Button
                variant={paneel === "kaart" ? "default" : "ghost"}
                className="h-10 rounded-full px-3"
                onClick={() => setPaneel("kaart")}
              >
                <MapIcon className="mr-1 h-4 w-4" />
                Kaart
              </Button>
            </div>
          )}
          {!spel.onthuld && (
            <Button
              variant="secondary"
              className="h-10 px-3"
              disabled={zoeken}
              aria-label="Andere plek (zonder punten)"
              title="Andere plek: deze foto overslaan, zonder puntenverlies"
              onClick={() => void nieuwePlek({})}
            >
              <SkipForward className="h-4 w-4" />
              {breed && <span>Andere plek</span>}
            </Button>
          )}
          {!spel.onthuld ? (
            <Button
              className="h-10 px-4"
              disabled={!eenGok}
              onClick={onthul}
              title={alleGokken ? "" : "Nog niet iedereen heeft gegokt"}
            >
              Onthullen
            </Button>
          ) : (
            <Button className="h-10 px-4" disabled={zoeken} onClick={volgende}>
              {spel.ronde >= spel.rondes ? "Eindstand" : zoeken ? "Zoeken…" : "Volgende plek"}
            </Button>
          )}
        </div>
      </div>

      {/* foto en kaart */}
      <div className={cn("relative min-h-0 flex-1", breed ? "grid grid-cols-2" : "flex")}>
        {(breed || paneel === "foto") && (
          <div className="relative min-h-0 min-w-0 flex-1">{foto}</div>
        )}
        {(breed || paneel === "kaart") && (
          <div className={cn("relative min-h-0 min-w-0 flex-1", breed && "border-l border-border")}>
            {kaart}
          </div>
        )}
        {zoeken && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60">
            <div className="rounded-xl border bg-card px-4 py-2 shadow-lg">
              <Wacht />
            </div>
          </div>
        )}
        {fout && (
          <div className="absolute left-1/2 top-3 z-10 flex -translate-x-1/2 items-center gap-2 rounded-xl border bg-card px-3 py-2 shadow-lg">
            <span className="font-semibold text-destructive">{fout}</span>
            <Button variant="secondary" className="h-10" onClick={() => nieuwePlek({})}>
              Andere plek
            </Button>
          </div>
        )}
      </div>

      {/* uitslag van de ronde */}
      {spel.onthuld && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border bg-muted/50 px-3 py-1.5">
          <span className="font-bold">
            <span
              className="mr-1 inline-block h-3 w-3 rounded-full align-middle"
              style={{ background: ANTWOORD }}
            />
            {plek.bekend ? "" : "In de buurt van "}
            {plek.plaats}, {plek.land}
          </span>
          {teams.map((t) => {
            const g = spel.gokken[t];
            const km = g ? afstandKm(g, [plek.lat, plek.lon]) : null;
            return (
              <span key={t} className="tabular-nums">
                <b style={{ color: TEAM[t].kleur }}>
                  {spel.modus === "teams" ? TEAM[t].naam : "Klas"}
                </b>{" "}
                {km == null ? (
                  "geen gok, 0 punten"
                ) : (
                  <>
                    {afstandTekst(km)} ernaast · {oordeel(km)} · <b>+{punten(km)}</b>
                  </>
                )}
              </span>
            );
          })}
          <a
            href={plek.link}
            target="_blank"
            rel="noreferrer"
            className="ml-auto text-[0.75em] text-muted-foreground underline"
          >
            Foto: {plek.maker || "Mapillary"}, CC BY-SA
          </a>
        </div>
      )}
    </div>
  );
}
