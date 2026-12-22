import { useEffect, useRef, useState } from "react";
import { Dices, Minus, Plus } from "lucide-react";
import { InstelGroep, Keuze } from "../instellen";
import type { WidgetProps } from "../registry";
import { randInt } from "../hooks";

const MODES: Record<string, { label: string; faces: string[] }> = {
  ogen: { label: "Ogen (1–6)", faces: ["1", "2", "3", "4", "5", "6"] },
  cijfers: { label: "Cijfers 1–10", faces: Array.from({ length: 10 }, (_, i) => String(i + 1)) },
  af: { label: "Letters A–F", faces: "ABCDEF".split("") },
  az: { label: "Letters A–Z", faces: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("") },
};
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[27, 27], [50, 50], [73, 73]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
};
/** Stand van de kubus waarbij vlak 0..5 naar voren wijst; tegenover elkaar liggende vlakken zijn samen 7. */
const VLAK = ["rotateY(0deg)", "rotateX(90deg)", "rotateY(90deg)", "rotateY(-90deg)", "rotateX(-90deg)", "rotateY(180deg)"];
const NAAR_VOREN: [number, number][] = [[0, 0], [-90, 0], [0, -90], [0, 90], [90, 0], [0, 180]];
const DUUR = 1100;

interface Stand { vlak: number; draai: number }

function Steen({ waarde, mode, stand, vertraging }: { waarde: string; mode: string; stand: Stand; vertraging: number }) {
  const alle = MODES[mode]!.faces;
  const ogen = mode === "ogen";
  const voor = ogen ? Number(waarde) - 1 : stand.vlak;
  const [x, y] = NAAR_VOREN[voor] ?? [0, 0];
  const n = stand.draai * 360;
  const start = Math.max(0, alle.indexOf(waarde));
  return (
    <div className="ds-vak">
      <div className="ds-schaduw" />
      <div className="ds-kijk" role="img" aria-label={waarde}>
        <div className="ds-kubus" style={{ transform: `rotateX(${x + n}deg) rotateY(${y + n}deg)`, transitionDelay: `${vertraging}ms` }}>
          {VLAK.map((draai, i) => {
            const f = ogen ? String(i + 1) : alle[(start + ((i - voor + 6) % 6)) % alle.length]!;
            return (
              <div key={i} className="ds-vlak" style={{ transform: `${draai} translateZ(calc(var(--steen) / 2))` }}>
                {ogen ? <svg viewBox="0 0 100 100" aria-hidden>{PIPS[i + 1]!.map(([a, b], j) => <circle key={j} cx={a} cy={b} r="9.5" />)}</svg> : <span aria-hidden>{f}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Dobbelstenen({ data, update }: WidgetProps) {
  const mode = MODES[data.mode] ? data.mode : "ogen";
  const faces = MODES[mode]!.faces;
  const aantal = Math.min(6, Math.max(1, Number(data.count) || 1));
  const [rolt, setRolt] = useState(false);
  const [standen, setStanden] = useState<Stand[]>(() => Array.from({ length: 6 }, () => ({ vlak: 0, draai: 0 })));
  const klok = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(klok.current), []);
  const values: string[] = Array.from({ length: aantal }, (_, i) => (faces.includes(data.values?.[i]) ? data.values[i] : faces[0]!));
  const gooi = () => {
    if (rolt) return;
    setRolt(true);
    // De uitslag staat meteen vast; de kubussen draaien er zichtbaar naartoe.
    update({ values: Array.from({ length: aantal }, () => faces[randInt(faces.length)]!) });
    setStanden((s) => s.map((v) => ({ vlak: randInt(6), draai: v.draai + 2 })));
    klok.current = setTimeout(() => setRolt(false), DUUR + aantal * 60);
  };
  const telt = (mode === "ogen" || mode === "cijfers") && aantal > 1;
  const cel = `max(${Array.from({ length: aantal }, (_, i) => `min(${99 / (i + 1)}cqw, ${99 / Math.ceil(aantal / (i + 1))}cqh)`).join(", ")})`;
  return (
    <div className="ds">
      <button type="button" className="ds-mat" aria-label="Gooien door op de mat te tikken" onClick={gooi}>
        <div className="ds-stenen" style={{ "--cel": cel } as React.CSSProperties}>
          {values.map((v, i) => <Steen key={i} waarde={v} mode={mode} stand={standen[i]!} vertraging={i * 60} />)}
        </div>
      </button>
      <div className="ds-balk">
        <div className="ds-aantal">
          <button type="button" aria-label="Minder stenen" disabled={aantal <= 1 || rolt} onClick={() => update({ count: aantal - 1 })}><Minus /></button>
          <span aria-label={`${aantal} stenen`}>{aantal}</span>
          <button type="button" aria-label="Meer stenen" disabled={aantal >= 6 || rolt} onClick={() => update({ count: aantal + 1 })}><Plus /></button>
        </div>
        {telt && <div className="ds-totaal" role="status">{rolt ? "…" : <>= <b>{values.reduce((a, v) => a + Number(v), 0)}</b></>}</div>}
        <button type="button" className="ds-gooi" disabled={rolt} onClick={gooi}><Dices /><span>Gooien</span></button>
      </div>
    </div>
  );
}
export function DobbelSettings({ data, update }: WidgetProps) {
  return (
    <InstelGroep titel="Soort steen">
      <Keuze value={data.mode} opties={Object.entries(MODES).map(([k, m]) => [k, m.label] as const)} onChange={(k) => update({ mode: k, values: [] })} kolommen={2} />
    </InstelGroep>
  );
}
