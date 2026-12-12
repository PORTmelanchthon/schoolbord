import { useRef, useState } from "react";
import { Move, RotateCw, X } from "lucide-react";
import { uiZoom, viewH, viewW } from "../uiscale";
import { HEADER_H } from "../geometry";
import { BOOG_R, EENHEID, HALF, armPunt, draaiHoek, naarLokaal, naarWereld, rondDraai, type MeetStand } from "../meet";

type P = [number, number];
const RAND = "#1e3a5f";
const VULLING = "rgba(214,232,255,0.42)";

/** Geodriehoek of gradenboog over het bord. Verplaatsen en draaien gaat via grepen; binnenin kun je gewoon tekenen,
 *  zoals op een doorzichtige geodriehoek. touch-action staat op de <svg> zelf: Chrome negeert het op SVG-onderdelen. */
export function MeetOverlay({ stand, zet, sluit }: { stand: MeetStand; zet: (s: MeetStand) => void; sluit: () => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const vingers = useRef(new Map<number, P>());
  const modus = useRef<"schuif" | "draai" | "arm" | null>(null);
  const laatst = useRef(stand);
  const [draaiend, setDraaiend] = useState(false);
  laatst.current = stand;

  const pt = (e: React.PointerEvent): P => {
    const r = svg.current!.getBoundingClientRect(), k = uiZoom();
    return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
  };
  const start = (m: "schuif" | "draai" | "arm") => (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    modus.current = m;
    if (m === "draai") setDraaiend(true);
    vingers.current.set(e.pointerId, pt(e));
  };
  const beweeg = (e: React.PointerEvent) => {
    const oud = vingers.current.get(e.pointerId);
    if (!oud || !modus.current) return;
    const p = pt(e), s = laatst.current;
    if (modus.current === "draai") {
      zet({ ...s, rot: rondDraai((Math.atan2(p[1] - s.y, p[0] - s.x) * 180) / Math.PI) });
    } else if (modus.current === "arm") {
      const [lx, ly] = naarLokaal(s, p);
      const g = (Math.atan2(-ly, lx) * 180) / Math.PI;
      zet({ ...s, arm: Math.round(Math.max(0, Math.min(180, g < -90 ? 180 : g))) });
    } else if (vingers.current.size >= 2) {
      // twee vingers: draaien en verschuiven om het midden tussen de vingers
      const [aId, bId] = [...vingers.current.keys()];
      const a0 = vingers.current.get(aId!)!, b0 = vingers.current.get(bId!)!;
      const a1 = e.pointerId === aId ? p : a0, b1 = e.pointerId === bId ? p : b0;
      const d = Math.atan2(b1[1] - a1[1], b1[0] - a1[0]) - Math.atan2(b0[1] - a0[1], b0[0] - a0[0]);
      const m0: P = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2], m1: P = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2];
      const dx = s.x - m0[0], dy = s.y - m0[1], c = Math.cos(d), n = Math.sin(d);
      zet({ ...s, x: m1[0] + dx * c - dy * n, y: m1[1] + dx * n + dy * c, rot: s.rot + (d * 180) / Math.PI });
    } else {
      zet({ ...s, x: s.x + p[0] - oud[0], y: s.y + p[1] - oud[1] });
    }
    vingers.current.set(e.pointerId, p);
  };
  const eind = (e: React.PointerEvent) => {
    vingers.current.delete(e.pointerId);
    if (!vingers.current.size) {
      if (modus.current === "schuif") zet({ ...laatst.current, rot: rondDraai(laatst.current.rot) });
      modus.current = null;
      setDraaiend(false);
    }
  };
  const toets = (e: React.KeyboardEvent) => {
    const s = stand, stap = e.shiftKey ? 10 : 1;
    const m: Record<string, Partial<MeetStand>> = {
      ArrowLeft: { x: s.x - stap }, ArrowRight: { x: s.x + stap }, ArrowUp: { y: s.y - stap }, ArrowDown: { y: s.y + stap },
      "[": { rot: s.rot - stap }, "]": { rot: s.rot + stap },
    };
    if (m[e.key]) { e.preventDefault(); zet({ ...s, ...m[e.key] }); }
    if (e.key === "Escape") sluit();
  };

  const geo = stand.vorm === "geo";
  const eindX = geo ? HALF : BOOG_R + 10;
  const draaiP = naarWereld(stand, [eindX + 30, 0]);
  const sluitP = naarWereld(stand, [-eindX - 30, 0]);
  const greepP = naarWereld(stand, geo ? [0, -HALF * 0.8] : [0, -BOOG_R * 0.24]);
  // tijdens het draaien raak je de greep niet aan: daar staat dan de draaihoek
  const leesP = geo ? greepP : naarWereld(stand, [0, -BOOG_R * 0.5]);
  // bij de geodriehoek is de draaiing geen meetwaarde: alleen tonen tijdens het draaien
  const lees = geo ? (draaiend ? `gedraaid ${draaiHoek(stand.rot)}°` : null) : `${stand.arm}°`;
  const hendel = "pointer-events-auto cursor-grab touch-none";
  const lw = lees ? Math.max(68, lees.length * 11 + 20) : 0;

  return (
    <svg ref={svg} className="pointer-events-none fixed left-0 z-[41] select-none"
      style={{ touchAction: "none", top: HEADER_H, width: "calc(100vw/var(--sb-zoom,1))", height: `calc((100vh/var(--sb-zoom,1)) - ${HEADER_H}px)` }}
      viewBox={`0 0 ${viewW()} ${viewH() - HEADER_H}`} aria-label={geo ? "Geodriehoek" : "Gradenboog"}>
      <g transform={`translate(${stand.x} ${stand.y}) rotate(${stand.rot})`}>
        <g className="pointer-events-none">{geo ? <Geodriehoek /> : <Gradenboog />}</g>
        {!geo && (
          <g className={hendel} onPointerDown={start("arm")} onPointerMove={beweeg} onPointerUp={eind} onPointerCancel={eind}>
            <Arm graden={stand.arm} />
          </g>
        )}
      </g>
      <Knop p={greepP} label={`${geo ? "Geodriehoek" : "Gradenboog"} verplaatsen (pijltjes; [ en ] draaien)`} role="slider" tabIndex={0}
        aria-valuenow={geo ? draaiHoek(stand.rot) : stand.arm} onKeyDown={toets} className="cursor-grab"
        onPointerDown={start("schuif")} onPointerMove={beweeg} onPointerUp={eind} onPointerCancel={eind}><Move x={-10} y={-10} width={20} height={20} /></Knop>
      <Knop p={draaiP} label="Draaien" onPointerDown={start("draai")} onPointerMove={beweeg} onPointerUp={eind} onPointerCancel={eind}><RotateCw x={-10} y={-10} width={20} height={20} /></Knop>
      <Knop p={sluitP} label="Weghalen" onClick={sluit}><X x={-10} y={-10} width={20} height={20} /></Knop>
      {lees && <g className="pointer-events-none">
        <rect x={leesP[0] - lw / 2} y={leesP[1] - 17} width={lw} height={34} rx={17} fill="white" stroke={RAND} strokeOpacity={0.25} />
        <text x={leesP[0]} y={leesP[1] + 7} textAnchor="middle" fontSize={20} fontWeight={700} fill={RAND}>{lees}</text>
      </g>}
    </svg>
  );
}

function Knop({ p, label, children, className, ...rest }: { p: P; label: string; children: React.ReactNode } & React.SVGProps<SVGGElement>) {
  return (
    <g transform={`translate(${p[0]} ${p[1]})`} className={`pointer-events-auto touch-none ${className ?? "cursor-pointer"}`} role="button" aria-label={label} {...rest}>
      <title>{label}</title>
      <circle r={24} fill="transparent" />
      <circle r={18} fill="white" stroke={RAND} strokeOpacity={0.35} />
      <g color={RAND}>{children}</g>
    </g>
  );
}

const pol = (r: number, g: number): P => armPunt(g, r);

/** Schaalstreepjes en graden van 0 tot 180, om de oorsprong. */
function Gradenschaal({ r, buiten, binnen, klein, binnenStap = 30, rand = 0 }: { r: number; buiten: number; binnen: number | null; klein: number; binnenStap?: number; rand?: number }) {
  const strepen = [];
  for (let g = rand; g <= 180 - rand; g += klein) {
    const l = g % 10 === 0 ? 14 : g % 5 === 0 ? 9 : 5;
    const [x1, y1] = pol(r, g), [x2, y2] = pol(r - l, g);
    strepen.push(<line key={g} x1={x1} y1={y1} x2={x2} y2={y2} stroke={RAND} strokeWidth={g % 10 === 0 ? 1.4 : 0.9} />);
  }
  const labels = [];
  for (let g = 0; g <= 180; g += 10) {
    if (rand && (g <= rand + 5 || g >= 175 - rand)) continue; // bij de rand zouden ze over de cm-cijfers vallen
    const [x, y] = pol(buiten, g), op = g === 0 || g === 180 ? -8 : 4;
    labels.push(<text key={`b${g}`} x={x} y={y + op} textAnchor="middle" fontSize={11} fill={RAND}>{g}</text>);
    if (binnen !== null && g % binnenStap === 0 && g !== 0 && g !== 180) {
      const [xi, yi] = pol(binnen, g);
      labels.push(<text key={`i${g}`} x={xi} y={yi + 3} textAnchor="middle" fontSize={9} fill={RAND} opacity={0.7}>{180 - g}</text>);
    }
  }
  return <>{strepen}{labels}</>;
}

function Geodriehoek() {
  const strepen = [];
  for (let i = -20; i <= 20; i++) {
    const x = (i * EENHEID) / 2, heel = i % 2 === 0;
    strepen.push(<line key={i} x1={x} y1={0} x2={x} y2={heel ? -14 : -8} stroke={RAND} strokeWidth={heel ? 1.4 : 0.9} />);
    if (heel && Math.abs(i) < 20) strepen.push(<text key={`t${i}`} x={x} y={-19} textAnchor="middle" fontSize={11} fill={RAND}>{Math.abs(i / 2)}</text>);
  }
  return (
    <>
      <path d={`M ${-HALF} 0 L ${HALF} 0 L 0 ${-HALF} Z`} fill={VULLING} stroke={RAND} strokeWidth={1.5} strokeLinejoin="round" />
      {strepen}
      <Gradenschaal r={160} buiten={137} binnen={118} klein={5} rand={10} />
      <line x1={0} y1={0} x2={0} y2={-HALF + 30} stroke={RAND} strokeOpacity={0.35} strokeDasharray="4 4" />
      <circle r={4} fill="none" stroke={RAND} />
    </>
  );
}

function Gradenboog() {
  const R = BOOG_R + 10;
  return (
    <>
      <path d={`M ${-R} 16 L ${R} 16 L ${R} 0 A ${R} ${R} 0 0 0 ${-R} 0 Z`} fill={VULLING} stroke={RAND} strokeWidth={1.5} />
      <Gradenschaal r={R} buiten={R - 26} binnen={R - 46} klein={1} binnenStap={10} />
      <line x1={-R} y1={0} x2={R} y2={0} stroke={RAND} strokeOpacity={0.5} />
      <path d={`M -14 0 A 14 14 0 0 1 14 0`} fill="none" stroke={RAND} />
      <circle r={3} fill={RAND} />
    </>
  );
}

function Arm({ graden }: { graden: number }) {
  const [x, y] = armPunt(graden, BOOG_R + 60);
  const [bx, by] = armPunt(graden, 42);
  return (
    <>
      <line x1={0} y1={0} x2={x} y2={y} stroke="transparent" strokeWidth={28} />
      <line x1={0} y1={0} x2={x} y2={y} stroke="#EE257D" strokeWidth={2.5} />
      <path d={`M 42 0 A 42 42 0 0 0 ${bx} ${by}`} fill="none" stroke="#EE257D" strokeWidth={2} />
      <circle cx={x} cy={y} r={14} fill="#EE257D" fillOpacity={0.9} stroke="white" strokeWidth={2} />
    </>
  );
}
